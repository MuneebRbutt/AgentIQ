"""Administrator login, logout and session resolution (ADR-0015).

Same rules as operator login (FR-01-03): one generic error for every failure, bcrypt run
even for unknown emails, and a temporary lock after repeated wrong passwords. Tokens carry
the admin audience, so they are useless against the operator API and the other way round.
"""

import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.admin.models import AdminSession, PlatformAdmin
from app.auth.schemas import validate_new_email, validate_new_password
from app.auth.service import INVALID_CREDENTIALS, INVALID_SESSION, normalize_email
from app.core.clock import Clock
from app.core.config import Settings
from app.core.errors import AuthenticationError, ConflictError, ValidationError
from app.core.logging import get_logger
from app.core.security import (
    ADMIN_AUDIENCE,
    InvalidTokenError,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

log = get_logger(__name__)


@dataclass(frozen=True, slots=True)
class AdminLoginResult:
    access_token: str
    expires_at: datetime
    admin: PlatformAdmin


@dataclass(frozen=True, slots=True)
class AdminContext:
    """Who is calling the admin API. Administrators are not scoped to a tenant."""

    admin_id: uuid.UUID
    session_id: uuid.UUID


class AdminAuthService:
    def __init__(self, db: AsyncSession, settings: Settings, clock: Clock) -> None:
        self._db = db
        self._settings = settings
        self._clock = clock

    async def login(self, email: str, password: str) -> AdminLoginResult:
        now = self._clock.now()
        admin = await self._db.scalar(
            select(PlatformAdmin).where(PlatformAdmin.email == normalize_email(email))
        )
        password_ok = verify_password(password, admin.password_hash if admin else None)

        if admin is None:
            log.info("admin_login_failed", reason="unknown_email")
            raise AuthenticationError(INVALID_CREDENTIALS)
        if not admin.is_active:
            log.info("admin_login_failed", reason="inactive", admin_id=str(admin.id))
            raise AuthenticationError(INVALID_CREDENTIALS)
        if admin.locked_until is not None and admin.locked_until > now:
            log.info("admin_login_failed", reason="locked", admin_id=str(admin.id))
            raise AuthenticationError(INVALID_CREDENTIALS)
        if not password_ok:
            await self._record_failed_attempt(admin, now)
            raise AuthenticationError(INVALID_CREDENTIALS)

        admin.failed_login_attempts = 0
        admin.locked_until = None
        admin.last_login_at = now
        session = AdminSession(
            id=uuid.uuid4(),
            admin_id=admin.id,
            expires_at=now + timedelta(minutes=self._settings.access_token_ttl_minutes),
            last_seen_at=now,
        )
        self._db.add(session)
        await self._db.commit()

        token, expires_at = create_access_token(
            self._settings,
            operator_id=admin.id,
            session_id=session.id,
            issued_at=now,
            audience=ADMIN_AUDIENCE,
        )
        log.info("admin_login_succeeded", admin_id=str(admin.id))
        return AdminLoginResult(access_token=token, expires_at=expires_at, admin=admin)

    async def _record_failed_attempt(self, admin: PlatformAdmin, now: datetime) -> None:
        admin.failed_login_attempts += 1
        locked = admin.failed_login_attempts >= self._settings.login_max_failed_attempts
        if locked:
            admin.locked_until = now + timedelta(minutes=self._settings.login_lockout_minutes)
            admin.failed_login_attempts = 0
        await self._db.commit()
        log.info("admin_login_failed", reason="bad_password", admin_id=str(admin.id), locked=locked)

    async def authenticate(self, token: str) -> AdminContext:
        now = self._clock.now()
        try:
            claims = decode_access_token(self._settings, token, now=now, audience=ADMIN_AUDIENCE)
        except InvalidTokenError as exc:
            log.info("admin_token_rejected", reason=str(exc))
            raise AuthenticationError(INVALID_SESSION) from exc

        row = (
            await self._db.execute(
                select(AdminSession.id, PlatformAdmin.id)
                .join(PlatformAdmin, AdminSession.admin_id == PlatformAdmin.id)
                .where(
                    AdminSession.id == claims.session_id,
                    PlatformAdmin.id == claims.operator_id,
                    AdminSession.revoked_at.is_(None),
                    AdminSession.expires_at > now,
                    PlatformAdmin.is_active.is_(True),
                )
            )
        ).one_or_none()
        if row is None:
            log.info("admin_token_rejected", reason="session_inactive")
            raise AuthenticationError(INVALID_SESSION)
        session_id, admin_id = row
        return AdminContext(admin_id=admin_id, session_id=session_id)

    async def logout(self, context: AdminContext) -> None:
        await self._db.execute(
            update(AdminSession)
            .where(AdminSession.id == context.session_id, AdminSession.revoked_at.is_(None))
            .values(revoked_at=self._clock.now())
        )
        await self._db.commit()
        log.info("admin_logout", admin_id=str(context.admin_id))

    async def create_admin(self, *, email: str, full_name: str, password: str) -> PlatformAdmin:
        """Create an administrator (CLI only: there is no way to do this over HTTP)."""
        try:
            normalized = validate_new_email(email)
            validate_new_password(password)
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc
        existing = await self._db.scalar(
            select(PlatformAdmin.id).where(PlatformAdmin.email == normalized)
        )
        if existing is not None:
            raise ConflictError("An administrator with this email already exists.")
        admin = PlatformAdmin(
            email=normalized,
            full_name=full_name.strip(),
            password_hash=hash_password(password),
            is_active=True,
            failed_login_attempts=0,
        )
        self._db.add(admin)
        await self._db.commit()
        return admin
