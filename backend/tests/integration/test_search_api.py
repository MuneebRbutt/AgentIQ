"""The dashboard's search box and the conversation list's names and summaries (FR-08-03,
ADR-0016), always inside one business (NFR03-02)."""

from typing import Any

import httpx
import pytest
from fastapi import FastAPI
from sqlalchemy.ext.asyncio import AsyncSession

from app.knowledge.dependencies import get_llm
from tests.fakes import FakeLLM
from tests.integration.conftest import FakeClock, OperatorFactory, next_tuesday
from tests.integration.test_sessions_api import PHONE, Console, _console

pytestmark = pytest.mark.integration


async def _search(console: Console, q: str) -> dict[str, list[dict[str, Any]]]:
    response = await console.client.get(
        f"/api/v1/profiles/{console.profile.id}/search", params={"q": q}, headers=console.headers
    )
    assert response.status_code == 200, response.text
    found: dict[str, list[dict[str, Any]]] = response.json()
    return found


async def _booked_conversation(
    console: Console, app: FastAPI, clock: FakeClock
) -> tuple[str, dict[str, Any]]:
    """Ali Raza asks about parking, books a table and says thank you."""
    table = {
        "action": "create",
        "service_id": "dine-in",
        "party_size": 2,
        "date": str(next_tuesday(clock)),
        "time": "19:00",
        "customer_name": "Ali Raza",
    }
    llm = FakeLLM(
        understandings=[
            {"subtasks": [{"id": "k1", "agent": "knowledge", "question": "Is there parking?"}]},
            {"subtasks": [{"id": "b1", "agent": "booking", "booking": table}]},
            {"confirmation": "yes"},
            {"subtasks": []},
        ]
    )
    app.dependency_overrides[get_llm] = lambda: llm
    session = await console.start(customer_phone=PHONE)
    assert session["summary"] is None and session["customer_name"] is None

    await console.say(session["id"], "Is there parking?")
    [asked] = (await console.get()).json()
    assert asked["summary"]["kind"] == "asked"
    assert asked["summary"]["question"] == "Is there parking?"

    await console.say(session["id"], "A table for two on Tuesday at 7, Ali Raza")
    [wants] = (await console.get()).json()
    assert (wants["summary"]["kind"], wants["customer_name"]) == ("asked_booking", "Ali Raza")

    booked = await console.say(session["id"], "yes")
    await console.say(session["id"], "thank you")
    return session["id"], booked["results"][0]["data"]


async def test_a_conversation_says_who_it_was_with_and_what_happened(
    live_app: FastAPI,
    live_client: httpx.AsyncClient,
    factory: OperatorFactory,
    clock: FakeClock,
    db: AsyncSession,
) -> None:
    console = await _console(live_client, factory, db)
    session_id, booking = await _booked_conversation(console, live_app, clock)

    listed = (await console.get()).json()[0]
    assert listed["customer_name"] == "Ali Raza"
    assert listed["summary"]["kind"] == "booked"
    assert listed["summary"]["booking_id"] == booking["booking_id"]
    assert listed["summary"]["service_id"] == "dine-in" and listed["summary"]["starts_at"]
    detail = (await console.get(f"/{session_id}")).json()
    assert detail["summary"] == listed["summary"]

    # Someone who cancels gives a reference and a phone number, not a name.
    cancel = {"action": "cancel", "reference": booking["reference"]}
    cancelling = FakeLLM(
        understandings=[
            {"subtasks": [{"id": "b1", "agent": "booking", "booking": cancel}]},
            {"confirmation": "yes"},
        ]
    )
    live_app.dependency_overrides[get_llm] = lambda: cancelling
    other = await console.start(customer_phone=PHONE)
    await console.say(other["id"], f"Cancel {booking['reference']} please")
    await console.say(other["id"], "yes")
    latest = (await console.get(f"/{other['id']}")).json()
    assert (latest["summary"]["kind"], latest["customer_name"]) == ("cancelled", "Ali Raza")
    booked = (await console.get(show="booked")).json()
    assert [s["id"] for s in booked] == [session_id]


async def test_search_finds_bookings_people_conversations_and_documents(
    live_app: FastAPI,
    live_client: httpx.AsyncClient,
    factory: OperatorFactory,
    clock: FakeClock,
    db: AsyncSession,
) -> None:
    console = await _console(live_client, factory, db)
    session_id, booking = await _booked_conversation(console, live_app, clock)
    upload = await live_client.post(
        f"/api/v1/profiles/{console.profile.id}/documents",
        files={"file": ("parking_100%.txt", b"Parking is free for guests.", "text/plain")},
        headers=console.headers,
    )
    assert upload.status_code == 201, upload.text

    by_name = await _search(console, "ali")
    assert [b["reference"] for b in by_name["bookings"]] == [booking["reference"]]
    assert [c["name"] for c in by_name["customers"]] == ["Ali Raza"]
    assert [c["id"] for c in by_name["conversations"]] == [session_id]

    by_reference = await _search(console, booking["reference"].lower())
    assert len(by_reference["bookings"]) == 1 and by_reference["customers"] == []
    by_phone = await _search(console, "0300-123")  # stored as +92 300 1234567
    assert len(by_phone["bookings"]) == len(by_phone["customers"]) == 1
    assert [d["filename"] for d in (await _search(console, "parking"))["documents"]] == [
        "parking_100%.txt"
    ]
    assert (await _search(console, "0%.t"))["documents"] != []  # % and _ are plain characters
    assert (await _search(console, "a%z"))["bookings"] == []

    too_short = await live_client.get(
        f"/api/v1/profiles/{console.profile.id}/search", params={"q": "a"}, headers=console.headers
    )
    assert too_short.status_code == 422


async def test_search_never_reaches_another_business(
    live_app: FastAPI,
    live_client: httpx.AsyncClient,
    factory: OperatorFactory,
    clock: FakeClock,
    db: AsyncSession,
) -> None:
    console = await _console(live_client, factory, db)
    await _booked_conversation(console, live_app, clock)
    rival = await _console(live_client, factory, db, "owner@rival.example.com", "Rival Grill")

    assert await _search(rival, "ali") == {
        "bookings": [],
        "customers": [],
        "conversations": [],
        "documents": [],
    }
    foreign = await live_client.get(
        f"/api/v1/profiles/{console.profile.id}/search", params={"q": "ali"}, headers=rival.headers
    )
    assert foreign.status_code == 404
