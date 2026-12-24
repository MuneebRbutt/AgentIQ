"""What platform administrators can see and do across businesses (ADR-0015).

This is the one place that reads across tenants on purpose. Operator routes keep using
`scoped()` with the tenant from their session (NFR03-02); nothing here is reachable with
an operator token.
"""

import uuid
from datetime import timedelta
from urllib.parse import urlsplit

from sqlalchemy import exists, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.admin.schemas import (
    BusinessDetail,
    BusinessSummary,
    NewBusiness,
    NewOperator,
    OperatorUpdate,
    PlatformCounts,
    PlatformOverview,
    ProfileChannels,
    ServiceStatus,
    StaffOut,
)
from app.auth.models import Operator, OperatorSession
from app.auth.schemas import OperatorOut, validate_new_password
from app.auth.service import AuthService
from app.channels.email.api_schemas import EmailAddressOut
from app.channels.email.models import EmailAddress
from app.channels.voice.api_schemas import PhoneNumberOut
from app.channels.voice.models import PhoneNumber
from app.conversations.models import Interaction
from app.core.clock import Clock
from app.core.config import Settings
from app.core.errors import NotFoundError, ValidationError
from app.core.logging import get_logger
from app.core.security import hash_password
from app.demo_requests.models import DemoRequest
from app.escalations.models import Escalation
from app.followups.models import FollowUpTask
from app.profiles.models import BusinessProfile
from app.profiles.service import ProfileService
from app.tenancy.models import Tenant

log = get_logger(__name__)

BUSINESS_NOT_FOUND = "Business not found."
OPERATOR_NOT_FOUND = "Operator not found."
PROFILE_NOT_FOUND = "Business profile not found."


def _host(url: str) -> str:
    return urlsplit(url).netloc or url


def service_statuses(settings: Settings) -> list[ServiceStatus]:
    """Which shared services are set up. Reports presence of keys, never their values."""
    twilio = bool(settings.twilio_account_sid and settings.twilio_auth_token)
    signatures = settings.twilio_auth_token is not None and settings.twilio_validate_signature
    return [
        ServiceStatus(
            key="llm",
            name="Language model",
            configured=settings.llm_api_key is not None,
            detail=f"{settings.llm_model} at {_host(settings.llm_base_url)}",
        ),
        ServiceStatus(
            key="twilio",
            name="Twilio voice and SMS",
            configured=twilio,
            detail="signatures checked" if signatures else "signatures not checked",
        ),
        ServiceStatus(
            key="public_url",
            name="Public webhook address",
            configured=settings.public_base_url is not None,
            detail=settings.public_base_url or "taken from each request",
        ),
        ServiceStatus(
            key="stt",
            name="Speech-to-text",
            configured=settings.stt_provider == "twilio" or settings.stt_api_key is not None,
            detail=settings.stt_provider
            if settings.stt_provider == "twilio"
            else f"{settings.stt_model} at {_host(settings.stt_base_url)}",
        ),
        ServiceStatus(
            key="tts",
            name="Text-to-speech",
            configured=settings.tts_provider == "twilio" or settings.tts_api_key is not None,
            detail=settings.tts_provider
            if settings.tts_provider == "twilio"
            else f"{settings.tts_model} ({settings.tts_voice}) at {_host(settings.tts_base_url)}",
        ),
        ServiceStatus(
            key="email",
            name="Email mailbox",
            configured=settings.email_inbound_enabled,
            detail=settings.imap_username or "IMAP and SMTP not set",
        ),
        ServiceStatus(
            key="sentiment",
            name="Sentiment model",
            configured=True,
            detail=settings.sentiment_provider,
        ),
    ]


class PlatformService:
    def __init__(self, db: AsyncSession, settings: Settings, clock: Clock) -> None:
        self._db = db
        self._settings = settings
        self._clock = clock

    async def _count(self, statement: object) -> int:
        return int(await self._db.scalar(statement) or 0)  # type: ignore[call-overload]

    async def overview(self) -> PlatformOverview:
        since = self._clock.now() - timedelta(days=7)
        counts = PlatformCounts(
            businesses=await self._count(select(func.count()).select_from(Tenant)),
            operators=await self._count(select(func.count()).select_from(Operator)),
            profiles=await self._count(select(func.count()).select_from(BusinessProfile)),
            phone_numbers=await self._count(select(func.count()).select_from(PhoneNumber)),
            email_addresses=await self._count(select(func.count()).select_from(EmailAddress)),
            conversations_last_7_days=await self._count(
                select(func.count()).select_from(Interaction).where(Interaction.created_at >= since)
            ),
            open_escalations=await self._count(
                select(func.count()).select_from(Escalation).where(Escalation.status == "open")
            ),
            failed_follow_ups=await self._count(
                select(func.count())
                .select_from(FollowUpTask)
                .where(FollowUpTask.status == "failed")
            ),
            new_demo_requests=await self._count(
                select(func.count()).select_from(DemoRequest).where(DemoRequest.status == "new")
            ),
        )
        return PlatformOverview(
            environment=self._settings.environment.value,
            counts=counts,
            services=service_statuses(self._settings),
        )

    async def _per_tenant(self, model: type, *where: object) -> dict[uuid.UUID, int]:
        statement = select(model.tenant_id, func.count()).group_by(model.tenant_id)  # type: ignore[attr-defined]
        if where:
            statement = statement.where(*where)  # type: ignore[arg-type]
        return {tenant_id: count for tenant_id, count in (await self._db.execute(statement)).all()}

    async def list_businesses(self) -> list[BusinessSummary]:
        tenants = list(await self._db.scalars(select(Tenant).order_by(Tenant.created_at)))
        operators = await self._per_tenant(Operator)
        profiles = await self._per_tenant(BusinessProfile)
        unreachable = await self._per_tenant(
            BusinessProfile,
            ~exists().where(PhoneNumber.profile_id == BusinessProfile.id),
            ~exists().where(EmailAddress.profile_id == BusinessProfile.id),
        )
        numbers = await self._per_tenant(PhoneNumber)
        addresses = await self._per_tenant(EmailAddress)
        escalations = await self._per_tenant(Escalation, Escalation.status == "open")
        return [
            BusinessSummary(
                id=t.id,
                name=t.name,
                created_at=t.created_at,
                operators=operators.get(t.id, 0),
                profiles=profiles.get(t.id, 0),
                unreachable_profiles=unreachable.get(t.id, 0),
                phone_numbers=numbers.get(t.id, 0),
                email_addresses=addresses.get(t.id, 0),
                open_escalations=escalations.get(t.id, 0),
            )
            for t in tenants
        ]

    async def _tenant(self, tenant_id: uuid.UUID) -> Tenant:
        tenant = await self._db.get(Tenant, tenant_id)
        if tenant is None:
            raise NotFoundError(BUSINESS_NOT_FOUND)
        return tenant

    async def create_business(self, body: NewBusiness) -> BusinessDetail:
        """Onboard a business: its tenant and its owner's operator account, together, and the
        assistant it starts with."""
        name = body.name.strip()
        if not name:
            raise ValidationError("Enter the business name.", extra={"field": "name"})
        tenant = Tenant(name=name)
        self._db.add(tenant)
        await self._db.flush()
        # create_operator commits; if it fails, the tenant is rolled back with it.
        try:
            await self._auth().create_operator(
                tenant=tenant,
                email=body.owner.email,
                full_name=body.owner.full_name,
                password=body.owner.password,
            )
        except Exception:
            await self._db.rollback()
            raise
        if body.profile is not None:
            await ProfileService(self._db, self._clock).create(tenant.id, body.profile)
        log.info("business_onboarded", tenant_id=str(tenant.id))
        return await self.business(tenant.id)

    async def add_operator(self, tenant_id: uuid.UUID, body: NewOperator) -> StaffOut:
        tenant = await self._tenant(tenant_id)
        operator = await self._auth().create_operator(
            tenant=tenant, email=body.email, full_name=body.full_name, password=body.password
        )
        return self._staff(operator)

    def _staff(self, operator: Operator) -> StaffOut:
        until = operator.locked_until
        locked = until is not None and until > self._clock.now()
        return StaffOut(
            **OperatorOut.model_validate(operator).model_dump(),
            locked_until=until if locked else None,
        )

    def _auth(self) -> AuthService:
        return AuthService(self._db, self._settings, self._clock)

    async def business(self, tenant_id: uuid.UUID) -> BusinessDetail:
        tenant = await self._tenant(tenant_id)
        operators = list(
            await self._db.scalars(
                select(Operator)
                .where(Operator.tenant_id == tenant.id)
                .order_by(Operator.created_at)
            )
        )
        profiles = list(
            await self._db.scalars(
                select(BusinessProfile)
                .where(BusinessProfile.tenant_id == tenant.id)
                .order_by(BusinessProfile.created_at)
            )
        )
        numbers = list(
            await self._db.scalars(
                select(PhoneNumber)
                .where(PhoneNumber.tenant_id == tenant.id)
                .order_by(PhoneNumber.created_at)
            )
        )
        addresses = list(
            await self._db.scalars(
                select(EmailAddress)
                .where(EmailAddress.tenant_id == tenant.id)
                .order_by(EmailAddress.created_at)
            )
        )
        return BusinessDetail(
            id=tenant.id,
            name=tenant.name,
            created_at=tenant.created_at,
            operators=[self._staff(o) for o in operators],
            profiles=[
                ProfileChannels(
                    id=p.id,
                    name=p.name,
                    domain=p.domain,
                    phone_numbers=[
                        PhoneNumberOut.model_validate(n) for n in numbers if n.profile_id == p.id
                    ],
                    email_addresses=[
                        EmailAddressOut.model_validate(a) for a in addresses if a.profile_id == p.id
                    ],
                )
                for p in profiles
            ],
        )

    async def update_operator(self, operator_id: uuid.UUID, body: OperatorUpdate) -> StaffOut:
        operator = await self._db.get(Operator, operator_id)
        if operator is None:
            raise NotFoundError(OPERATOR_NOT_FOUND)
        if body.password is not None:
            try:
                operator.password_hash = hash_password(validate_new_password(body.password))
            except ValueError as exc:
                raise ValidationError(str(exc), extra={"field": "password"}) from exc
        if body.unlock or body.password is not None:
            operator.locked_until = None
            operator.failed_login_attempts = 0
        if body.is_active is not None:
            operator.is_active = body.is_active
        if body.is_active is False or body.password is not None:
            await self._db.execute(
                update(OperatorSession)
                .where(
                    OperatorSession.operator_id == operator.id,
                    OperatorSession.revoked_at.is_(None),
                )
                .values(revoked_at=self._clock.now())
            )
        await self._db.commit()
        log.info(
            "operator_updated_by_admin",
            operator_id=str(operator.id),
            is_active=operator.is_active,
            unlocked=body.unlock,
            new_password=body.password is not None,
        )
        return self._staff(operator)

    async def profile(self, profile_id: uuid.UUID) -> BusinessProfile:
        """Any business's profile, for assigning its channels."""
        profile = await self._db.get(BusinessProfile, profile_id)
        if profile is None:
            raise NotFoundError(PROFILE_NOT_FOUND)
        return profile
