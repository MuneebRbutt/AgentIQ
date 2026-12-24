"""The dashboard's search box (FR-08-03, ADR-0016).

Plain text matching in Postgres, always inside the caller's tenant and profile. Questions
about the *content* of documents belong to the Knowledge agent; here a document is found by
its name.
"""

import re
from collections.abc import Sequence
from typing import Any

from pydantic import BaseModel
from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.bookings.api_schemas import BookingOut, CustomerOut, booking_out
from app.bookings.models import Booking, Customer
from app.conversations.api_schemas import SessionOut
from app.conversations.models import Interaction, Turn
from app.knowledge.api_schemas import DocumentOut
from app.knowledge.models import KnowledgeDocument
from app.profiles.models import BusinessProfile
from app.tenancy.scoping import scoped

EACH = 5  # results of each kind; the box shows a short list, not a page
MIN_PHONE_DIGITS = 3


class SearchOut(BaseModel):
    bookings: list[BookingOut]
    customers: list[CustomerOut]
    conversations: list[SessionOut]
    documents: list[DocumentOut]


class SearchService:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def search(self, profile: BusinessProfile, query: str) -> SearchOut:
        words = " ".join(query.split())
        pattern = f"%{_escape(words)}%"
        customer = or_(
            Customer.name.ilike(pattern),
            Customer.email.ilike(pattern),
            *_phone_matches(Customer.phone, words),
        )
        bookings = await self._db.execute(
            select(Booking, Customer)
            .join(Customer, Customer.id == Booking.customer_id)
            .where(
                Booking.tenant_id == profile.tenant_id,
                Booking.profile_id == profile.id,
                or_(Booking.reference.ilike(pattern), customer),
            )
            .order_by(Booking.starts_at.desc())
            .limit(EACH)
        )
        # Customers belong to the business; show those who booked with this profile.
        customers = await self._db.scalars(
            scoped(select(Customer), Customer, profile.tenant_id)
            .where(
                customer,
                select(Booking.id)
                .where(Booking.customer_id == Customer.id, Booking.profile_id == profile.id)
                .exists(),
            )
            .order_by(Customer.name)
            .limit(EACH)
        )
        conversations = await self._db.scalars(
            scoped(select(Interaction), Interaction, profile.tenant_id)
            .where(
                Interaction.profile_id == profile.id,
                or_(
                    Interaction.customer_name.ilike(pattern),
                    Interaction.customer_email.ilike(pattern),
                    *_phone_matches(Interaction.customer_phone, words),
                    select(Turn.id)
                    .where(Turn.interaction_id == Interaction.id, Turn.text.ilike(pattern))
                    .exists(),
                ),
            )
            .order_by(Interaction.updated_at.desc())
            .limit(EACH)
        )
        documents = await self._db.scalars(
            scoped(select(KnowledgeDocument), KnowledgeDocument, profile.tenant_id)
            .where(
                KnowledgeDocument.profile_id == profile.id,
                KnowledgeDocument.filename.ilike(pattern),
            )
            .order_by(KnowledgeDocument.filename)
            .limit(EACH)
        )
        return SearchOut(
            bookings=[booking_out(booking, person) for booking, person in bookings.all()],
            customers=[CustomerOut.model_validate(c) for c in customers],
            conversations=[SessionOut.model_validate(c) for c in conversations],
            documents=[DocumentOut.model_validate(d) for d in documents],
        )


def _escape(text: str) -> str:
    """Take the customer's % and _ literally."""
    return re.sub(r"([\\%_])", r"\\\1", text)


def _phone_matches(column: Any, words: str) -> Sequence[ColumnElement[bool]]:
    """Numbers are stored as they were given, so compare digits: "0300-1234567" finds
    "+92 300 1234567"."""
    if re.search(r"[^\d\s()+-]", words):
        return []
    digits = re.sub(r"\D", "", words).lstrip("0")
    if len(digits) < MIN_PHONE_DIGITS:
        return []
    return [func.regexp_replace(column, r"\D", "", "g").contains(digits)]
