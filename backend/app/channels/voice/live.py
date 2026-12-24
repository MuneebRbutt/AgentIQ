"""Calls happening right now, for the operator to watch (FR-08-03, ADR-0016).

The dashboard asks for this list every few seconds and opens the conversation itself to
follow a call. Nothing here can join or change a call.
"""

import uuid
from datetime import datetime, timedelta
from typing import Literal

from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import distinct_on
from sqlalchemy.ext.asyncio import AsyncSession

from app.channels.voice.models import VoiceCall
from app.conversations.models import Interaction, Turn
from app.core.clock import Clock
from app.profiles.models import BusinessProfile
from app.tenancy.scoping import scoped

# If Twilio's "call ended" message never arrives, the call must not look live for ever.
LONGEST_CALL = timedelta(hours=4)


class LiveCallOut(BaseModel):
    session_id: uuid.UUID
    customer_phone: str | None
    customer_name: str | None
    started_at: datetime
    turn_count: int
    # Listening to the caller, preparing the reply, or connecting them to a person.
    activity: Literal["listening", "thinking", "transferring"]
    # The latest words: the caller's while a reply is prepared, else the last thing said.
    latest_role: Literal["customer", "assistant"] | None
    latest_text: str | None


class LiveCallService:
    def __init__(self, db: AsyncSession, clock: Clock) -> None:
        self._db = db
        self._clock = clock

    async def in_progress(self, profile: BusinessProfile) -> list[LiveCallOut]:
        """Longest-running first."""
        statement = (
            select(VoiceCall, Interaction)
            .join(Interaction, Interaction.id == VoiceCall.interaction_id)
            .where(
                VoiceCall.tenant_id == profile.tenant_id,
                VoiceCall.profile_id == profile.id,
                VoiceCall.status == "in_progress",
                VoiceCall.started_at > self._clock.now() - LONGEST_CALL,
                Interaction.status != "closed",
            )
            .order_by(VoiceCall.started_at)
        )
        rows = (await self._db.execute(statement)).all()
        latest = await self._latest_turns([interaction.id for _, interaction in rows], profile)
        calls: list[LiveCallOut] = []
        for call, interaction in rows:
            role, text = latest.get(interaction.id, (None, None))
            if call.heard:
                role, text = "customer", call.heard
            calls.append(
                LiveCallOut(
                    session_id=interaction.id,
                    customer_phone=interaction.customer_phone,
                    customer_name=interaction.customer_name,
                    started_at=call.started_at,
                    turn_count=interaction.turn_count,
                    activity=call.activity,
                    latest_role=role,
                    latest_text=text,
                )
            )
        return calls

    async def _latest_turns(
        self, session_ids: list[uuid.UUID], profile: BusinessProfile
    ) -> dict[uuid.UUID, tuple[Literal["customer", "assistant"] | None, str | None]]:
        statement = (
            scoped(select(Turn).ext(distinct_on(Turn.interaction_id)), Turn, profile.tenant_id)
            .where(Turn.interaction_id.in_(session_ids))
            .order_by(Turn.interaction_id, Turn.seq.desc())
        )
        return {
            turn.interaction_id: ("customer" if turn.role == "customer" else "assistant", turn.text)
            for turn in await self._db.scalars(statement)
        }
