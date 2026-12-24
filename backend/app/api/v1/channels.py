"""How customers reach one of the caller's business profiles, read-only (ADR-0015).

    GET /profiles/{id}/channels    the profile's phone numbers and email addresses

Business owners see which number and address reach their assistant. Assigning them, and
everything about Twilio, webhooks and mailboxes, is the AgentIQ team's job in the admin
console (phone_numbers.py, email_addresses.py).
"""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel

from app.api.v1.profiles import CurrentProfile
from app.channels.email.addresses import EmailAddressService
from app.channels.email.api_schemas import EmailAddressOut
from app.channels.voice.api_schemas import PhoneNumberOut
from app.channels.voice.dependencies import get_phone_number_service
from app.channels.voice.numbers import PhoneNumberService
from app.core.config import Settings, get_settings
from app.db.session import DbSession

router = APIRouter(prefix="/profiles/{profile_id}/channels", tags=["channels"])


class ProfileChannelsOut(BaseModel):
    phone_numbers: list[PhoneNumberOut]
    email_addresses: list[EmailAddressOut]
    # Whether the platform can take calls and texts / read and answer email at all.
    calls_enabled: bool
    email_enabled: bool


@router.get(
    "",
    response_model=ProfileChannelsOut,
    responses={status.HTTP_404_NOT_FOUND: {"description": "No such profile in your business"}},
)
async def get_channels(
    profile: CurrentProfile,
    numbers: Annotated[PhoneNumberService, Depends(get_phone_number_service)],
    db: DbSession,
    settings: Annotated[Settings, Depends(get_settings)],
) -> Any:
    phone_numbers = await numbers.list_numbers(profile)
    return ProfileChannelsOut(
        phone_numbers=[PhoneNumberOut.model_validate(n) for n in phone_numbers],
        email_addresses=[
            EmailAddressOut.model_validate(a)
            for a in await EmailAddressService(db).list_addresses(profile)
        ],
        calls_enabled=settings.twilio_auth_token is not None,
        email_enabled=settings.email_inbound_enabled,
    )
