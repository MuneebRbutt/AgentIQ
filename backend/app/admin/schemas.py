"""Request and response bodies of the admin console API (ADR-0015)."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.auth.schemas import MAX_EMAIL_LENGTH, OperatorOut
from app.channels.email.api_schemas import EmailAddressOut
from app.channels.voice.api_schemas import PhoneNumberOut
from app.profiles.schema import BusinessProfileConfig


class AdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    last_login_at: datetime | None


class AdminTokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"  # noqa: S105  # OAuth2 token type, not a secret
    expires_at: datetime
    admin: AdminOut


# ---- platform overview -------------------------------------------------------------------


class ServiceStatus(BaseModel):
    """One shared service the platform depends on. Never carries a key or password."""

    key: str
    name: str
    configured: bool
    detail: str


class PlatformCounts(BaseModel):
    businesses: int
    operators: int
    profiles: int
    phone_numbers: int
    email_addresses: int
    conversations_last_7_days: int
    open_escalations: int
    failed_follow_ups: int
    new_demo_requests: int


class PlatformOverview(BaseModel):
    environment: str
    counts: PlatformCounts
    services: list[ServiceStatus]


# ---- businesses (tenants) ----------------------------------------------------------------


class BusinessSummary(BaseModel):
    id: uuid.UUID
    name: str
    created_at: datetime
    operators: int
    profiles: int
    # Profiles without a phone number or an email address: customers can't reach them.
    unreachable_profiles: int
    phone_numbers: int
    email_addresses: int
    open_escalations: int


class NewOperator(BaseModel):
    email: str = Field(min_length=3, max_length=MAX_EMAIL_LENGTH)
    full_name: str = Field(min_length=1, max_length=200)
    # A temporary password the administrator passes to the owner (no email invitations yet).
    password: str = Field(min_length=1, max_length=200)


class NewBusiness(BaseModel):
    """An account: one business, and the login of its owner (ADR-0019)."""

    owner: NewOperator
    # Usually one of the examples with another name. The account takes its name from here.
    profile: BusinessProfileConfig


class StaffOut(OperatorOut):
    """An operator as administrators see them: also whether wrong passwords locked them out."""

    locked_until: datetime | None = Field(description="Empty when the account isn't locked.")


class ProfileChannels(BaseModel):
    id: uuid.UUID
    name: str
    domain: str
    phone_numbers: list[PhoneNumberOut]
    email_addresses: list[EmailAddressOut]


class BusinessDetail(BaseModel):
    id: uuid.UUID
    name: str
    created_at: datetime
    operators: list[StaffOut]
    profiles: list[ProfileChannels]


class OperatorUpdate(BaseModel):
    """Deactivating an operator, or giving them a new password, ends their open sessions."""

    is_active: bool | None = None
    unlock: bool = False
    # For someone who forgot theirs; it also unlocks the account.
    password: str | None = Field(default=None, min_length=1, max_length=200)
