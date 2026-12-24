"""One line about each conversation for the operator's list (FR-08-03, ADR-0016).

"Booked Thu 10:00", "Asked: what are your opening hours?". Worked out from what the agents
did, so it costs no extra model call and can't claim something that didn't happen. It is
stored as facts, not as a sentence: the dashboard words it in the operator's language.
"""

import uuid
from collections.abc import Sequence
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel

from app.agents.booking.agent import BookingAction
from app.agents.contracts import AgentResult, AgentStatus
from app.orchestrator.understanding import Task

Kind = Literal["booked", "changed", "cancelled", "asked_booking", "asked", "message"]
_DONE: dict[BookingAction, Kind] = {
    BookingAction.CREATE: "booked",
    BookingAction.MODIFY: "changed",
    BookingAction.CANCEL: "cancelled",
}
# What matters more stays: a question after a booking doesn't hide the booking.
_WEIGHT: dict[Kind, int] = {
    "message": 0,
    "asked": 1,
    "asked_booking": 2,
    "booked": 3,
    "changed": 3,
    "cancelled": 3,
}
MAX_QUESTION = 160


class ConversationSummary(BaseModel):
    kind: Kind
    service_id: str | None = None
    starts_at: datetime | None = None  # the booking's time
    booking_id: uuid.UUID | None = None
    question: str | None = None  # what was asked, for "asked"


def summarize(
    current: ConversationSummary | None, turn: Sequence[tuple[Task, AgentResult]], text: str
) -> ConversationSummary:
    """The summary after one more turn: the most important thing so far, the latest first."""
    best = current
    for task, result in turn:
        found = _of(task, result)
        if best is None or _WEIGHT[found.kind] >= _WEIGHT[best.kind]:
            best = found
    return best or ConversationSummary(kind="message", question=_short(text))


def _of(task: Task, result: AgentResult) -> ConversationSummary:
    if task.booking is None:
        question = task.knowledge.question if task.knowledge else ""
        return ConversationSummary(kind="asked", question=_short(question))
    done = _DONE.get(task.booking.action)
    data: dict[str, Any] = result.data
    if result.status is AgentStatus.COMPLETED and done is not None:
        return ConversationSummary(
            kind=done,
            service_id=data.get("service_id"),
            starts_at=data.get("starts_at"),
            booking_id=data.get("booking_id"),
        )
    return ConversationSummary(kind="asked_booking", service_id=task.booking.service_id)


def _short(text: str) -> str:
    words = " ".join(text.split())
    return words if len(words) <= MAX_QUESTION else words[: MAX_QUESTION - 1].rstrip() + "…"
