"""FastAPI dependencies for the admin console API (ADR-0015).

`CurrentAdmin` makes a route administrator-only. Operator tokens fail here because they
carry the dashboard audience, not the admin one.
"""

import uuid
from typing import Annotated

import structlog
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.admin.auth import AdminAuthService, AdminContext
from app.admin.service import PlatformService
from app.auth.service import INVALID_SESSION
from app.core.clock import Clock, get_clock
from app.core.config import Settings, get_settings
from app.core.errors import AuthenticationError
from app.db.session import DbSession
from app.profiles.models import BusinessProfile

_bearer = HTTPBearer(
    auto_error=False, description="Access token from POST /api/v1/admin/auth/login"
)


def get_admin_auth_service(
    db: DbSession,
    settings: Annotated[Settings, Depends(get_settings)],
    clock: Annotated[Clock, Depends(get_clock)],
) -> AdminAuthService:
    return AdminAuthService(db, settings, clock)


def get_platform_service(
    db: DbSession,
    settings: Annotated[Settings, Depends(get_settings)],
    clock: Annotated[Clock, Depends(get_clock)],
) -> PlatformService:
    return PlatformService(db, settings, clock)


AdminAuthServiceDep = Annotated[AdminAuthService, Depends(get_admin_auth_service)]
PlatformServiceDep = Annotated[PlatformService, Depends(get_platform_service)]


async def get_current_admin(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    service: AdminAuthServiceDep,
) -> AdminContext:
    if credentials is None:
        raise AuthenticationError(INVALID_SESSION)
    context = await service.authenticate(credentials.credentials)
    structlog.contextvars.bind_contextvars(admin_id=str(context.admin_id))
    return context


CurrentAdmin = Annotated[AdminContext, Depends(get_current_admin)]


async def get_admin_profile(
    profile_id: uuid.UUID, _: CurrentAdmin, platform: PlatformServiceDep
) -> BusinessProfile:
    """Any business's profile, for administrator-only routes nested under it."""
    return await platform.profile(profile_id)


AdminProfile = Annotated[BusinessProfile, Depends(get_admin_profile)]
