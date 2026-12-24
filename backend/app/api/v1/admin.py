"""The admin console API: the AgentIQ team's side of the platform (ADR-0015).

    POST  /admin/auth/login | /admin/auth/logout      GET /admin/auth/me
    GET   /admin/overview                             counts and shared-service status
    GET   /admin/businesses                           every business on the platform
    POST  /admin/businesses                           onboard a business and its owner
    GET   /admin/templates/{domain}                   the example an assistant starts from
    GET   /admin/businesses/{id}                      operators, profiles and channels
    POST  /admin/businesses/{id}/operators            add a staff account
    PATCH /admin/operators/{id}                       access on or off, unlock, new password

Channel assignment (phone numbers, email addresses) is in phone_numbers.py and
email_addresses.py, under /admin/profiles/{profile_id}/…
"""

import uuid
from typing import Any

from fastapi import APIRouter, status
from sqlalchemy import select

from app.admin.dependencies import AdminAuthServiceDep, CurrentAdmin, PlatformServiceDep
from app.admin.models import PlatformAdmin
from app.admin.schemas import (
    AdminOut,
    AdminTokenResponse,
    BusinessDetail,
    BusinessSummary,
    NewBusiness,
    NewOperator,
    OperatorUpdate,
    PlatformOverview,
    StaffOut,
)
from app.auth.schemas import LoginRequest
from app.auth.service import INVALID_SESSION
from app.core.errors import AuthenticationError
from app.db.session import DbSession
from app.profiles.examples import load_example
from app.profiles.schema import BusinessProfileConfig, Domain

router = APIRouter(prefix="/admin", tags=["admin"])

_UNAUTHORIZED: dict[int | str, dict[str, Any]] = {
    status.HTTP_401_UNAUTHORIZED: {"description": "Not logged in as an administrator"}
}
_NOT_FOUND: dict[int | str, dict[str, Any]] = {
    **_UNAUTHORIZED,
    status.HTTP_404_NOT_FOUND: {"description": "No such business or operator"},
}


@router.post(
    "/auth/login",
    response_model=AdminTokenResponse,
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Invalid email or password"}},
)
async def admin_login(body: LoginRequest, service: AdminAuthServiceDep) -> AdminTokenResponse:
    result = await service.login(body.email, body.password)
    return AdminTokenResponse(
        access_token=result.access_token,
        expires_at=result.expires_at,
        admin=AdminOut.model_validate(result.admin),
    )


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT, responses=_UNAUTHORIZED)
async def admin_logout(admin: CurrentAdmin, service: AdminAuthServiceDep) -> None:
    await service.logout(admin)


@router.get("/auth/me", response_model=AdminOut, responses=_UNAUTHORIZED)
async def admin_me(admin: CurrentAdmin, db: DbSession) -> PlatformAdmin:
    found = await db.scalar(select(PlatformAdmin).where(PlatformAdmin.id == admin.admin_id))
    if found is None:
        raise AuthenticationError(INVALID_SESSION)
    return found


@router.get("/overview", response_model=PlatformOverview, responses=_UNAUTHORIZED)
async def overview(_: CurrentAdmin, platform: PlatformServiceDep) -> PlatformOverview:
    return await platform.overview()


@router.get("/businesses", response_model=list[BusinessSummary], responses=_UNAUTHORIZED)
async def list_businesses(_: CurrentAdmin, platform: PlatformServiceDep) -> list[BusinessSummary]:
    return await platform.list_businesses()


@router.post(
    "/businesses",
    response_model=BusinessDetail,
    status_code=status.HTTP_201_CREATED,
    responses={
        **_UNAUTHORIZED,
        status.HTTP_409_CONFLICT: {"description": "The owner's email has an account already"},
    },
)
async def create_business(
    body: NewBusiness, _: CurrentAdmin, platform: PlatformServiceDep
) -> BusinessDetail:
    return await platform.create_business(body)


@router.get("/templates/{domain}", response_model=BusinessProfileConfig, responses=_UNAUTHORIZED)
async def get_template(domain: Domain, _: CurrentAdmin) -> BusinessProfileConfig:
    """The same example owners start from, for setting up a business on their behalf."""
    return load_example(domain)


@router.get("/businesses/{business_id}", response_model=BusinessDetail, responses=_NOT_FOUND)
async def get_business(
    business_id: uuid.UUID, _: CurrentAdmin, platform: PlatformServiceDep
) -> BusinessDetail:
    return await platform.business(business_id)


@router.post(
    "/businesses/{business_id}/operators",
    response_model=StaffOut,
    status_code=status.HTTP_201_CREATED,
    responses={
        **_NOT_FOUND,
        status.HTTP_409_CONFLICT: {"description": "The email has an account already"},
    },
)
async def add_operator(
    business_id: uuid.UUID, body: NewOperator, _: CurrentAdmin, platform: PlatformServiceDep
) -> StaffOut:
    return await platform.add_operator(business_id, body)


@router.patch("/operators/{operator_id}", response_model=StaffOut, responses=_NOT_FOUND)
async def update_operator(
    operator_id: uuid.UUID, body: OperatorUpdate, _: CurrentAdmin, platform: PlatformServiceDep
) -> StaffOut:
    return await platform.update_operator(operator_id, body)
