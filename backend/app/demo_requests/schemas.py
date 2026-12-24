"""Request and response shapes of demo requests (ADR-0016)."""

import re
import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator

Text200 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Text1000 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]
Status = Literal["new", "handled"]

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE = re.compile(r"^\+?[0-9 ()-]{7,24}$")


class DemoRequestIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Text200
    business_name: Text200
    business_type: Literal["clinic", "hotel", "restaurant", "other"]
    contact: Annotated[str, StringConstraints(strip_whitespace=True, max_length=320)]
    message: Text1000 | None = None
    # A field people never see. Whoever fills it in is a script (see the router).
    website: Annotated[str, StringConstraints(max_length=500)] = ""

    @field_validator("contact")
    @classmethod
    def _reachable(cls, value: str) -> str:
        if not _EMAIL.match(value) and not _PHONE.match(value):
            raise ValueError("Enter an email address or a phone number we can reach you on.")
        return value


class DemoRequestReceived(BaseModel):
    received: Literal[True] = True


class DemoRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    business_name: str
    business_type: str
    contact: str
    message: str | None
    status: Status
    note: str | None
    handled_at: datetime | None
    created_at: datetime


class DemoRequestUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Status | None = None
    note: Text1000 | None = None
