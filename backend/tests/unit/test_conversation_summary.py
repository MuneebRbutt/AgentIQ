"""The one-line summary of a conversation (FR-08-03, ADR-0016)."""

from typing import Any

from app.agents.booking.agent import BookingSubtask
from app.agents.contracts import AgentResult, AgentStatus
from app.agents.knowledge.agent import KnowledgeSubtask
from app.conversations.summary import MAX_QUESTION, summarize
from app.orchestrator.understanding import Task

BOOKED = {
    "booking_id": "6f1c1f0e-0f5a-4b9e-9f57-0d6f0b6a1b11",
    "service_id": "follow-up",
    "starts_at": "2026-10-22T05:00:00+00:00",
}


def _asked(question: str) -> tuple[Task, AgentResult]:
    task = Task("k1", "knowledge", knowledge=KnowledgeSubtask(question=question))
    return task, AgentResult(agent="knowledge", status=AgentStatus.COMPLETED, message="")


def _booking(action: str, status: AgentStatus, **data: Any) -> tuple[Task, AgentResult]:
    subtask = BookingSubtask.model_validate({"action": action, "service_id": "follow-up"})
    result = AgentResult(agent="booking", status=status, message="", data=data)
    return Task("b1", "booking", booking=subtask), result


def test_a_conversation_grows_into_its_most_important_moment() -> None:
    asked = summarize(None, [_asked("What are your hours?")], "hours?")
    assert (asked.kind, asked.question) == ("asked", "What are your hours?")

    wants = summarize(asked, [_booking("create", AgentStatus.NEEDS_INFO)], "book me in")
    assert (wants.kind, wants.service_id) == ("asked_booking", "follow-up")

    booked = summarize(wants, [_booking("create", AgentStatus.COMPLETED, **BOOKED)], "yes")
    assert booked.kind == "booked" and str(booked.booking_id) == BOOKED["booking_id"]
    assert booked.starts_at is not None and booked.starts_at.hour == 5

    # A question afterwards doesn't hide the booking, but cancelling it replaces it.
    later = summarize(booked, [_asked("Is there parking?")], "parking?")
    assert later == booked
    gone = summarize(later, [_booking("cancel", AgentStatus.COMPLETED, **BOOKED)], "yes")
    assert gone.kind == "cancelled"


def test_only_what_happened_is_claimed() -> None:
    read_back = _booking("create", AgentStatus.NEEDS_CONFIRMATION, **BOOKED)
    free = _booking("check", AgentStatus.COMPLETED, **BOOKED)
    assert summarize(None, [read_back], "").kind == "asked_booking"
    assert summarize(None, [free], "").kind == "asked_booking"


def test_a_message_no_agent_handled_is_quoted() -> None:
    summary = summarize(None, [], "  hello \n there  " + "x" * 300)
    assert summary.kind == "message" and summary.question is not None
    assert summary.question.startswith("hello there") and len(summary.question) == MAX_QUESTION
    kept = summarize(summary, [_asked("Open on Sunday?")], "open on sunday?")
    assert kept.kind == "asked"
