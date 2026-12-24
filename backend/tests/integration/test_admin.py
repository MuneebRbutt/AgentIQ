"""The admin console API and its separation from the operator dashboard (ADR-0015)."""

import httpx
import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.profiles.examples import load_example
from app.profiles.schema import Domain
from app.profiles.service import ProfileService
from tests.integration.conftest import DEFAULT_PASSWORD, FakeClock, OperatorFactory, admin_headers

pytestmark = pytest.mark.integration

OWNER = {"email": "sara@grand.example.com", "full_name": "Sara Khan", "password": "temp-pass-123"}


async def _operator_headers(client: httpx.AsyncClient, email: str, password: str) -> dict[str, str]:
    login = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200, login.text
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


async def test_admin_login_is_separate_from_operator_login(
    live_client: httpx.AsyncClient, factory: OperatorFactory
) -> None:
    await factory.admin("team@agentiq.example.com")
    await factory.operator("owner@grand.example.com")

    # Each account logs in only through its own door, with the same generic error.
    wrong_door = await live_client.post(
        "/api/v1/auth/login",
        json={"email": "team@agentiq.example.com", "password": DEFAULT_PASSWORD},
    )
    assert wrong_door.status_code == 401
    owner_at_admin = await live_client.post(
        "/api/v1/admin/auth/login",
        json={"email": "owner@grand.example.com", "password": DEFAULT_PASSWORD},
    )
    assert owner_at_admin.status_code == 401
    assert owner_at_admin.json()["detail"] == wrong_door.json()["detail"]

    admin = await admin_headers(live_client, factory, "second@agentiq.example.com")
    me = await live_client.get("/api/v1/admin/auth/me", headers=admin)
    assert me.json()["email"] == "second@agentiq.example.com"


async def test_tokens_only_work_on_their_own_api(
    live_client: httpx.AsyncClient, factory: OperatorFactory
) -> None:
    admin = await admin_headers(live_client, factory)
    await factory.operator("owner@grand.example.com")
    owner = await _operator_headers(live_client, "owner@grand.example.com", DEFAULT_PASSWORD)

    assert (await live_client.get("/api/v1/admin/overview", headers=owner)).status_code == 401
    assert (await live_client.get("/api/v1/admin/businesses", headers=owner)).status_code == 401
    assert (await live_client.get("/api/v1/profiles", headers=admin)).status_code == 401
    assert (await live_client.get("/api/v1/auth/me", headers=admin)).status_code == 401
    assert (await live_client.get("/api/v1/admin/overview")).status_code == 401


async def test_admin_onboards_a_business_and_its_owner_logs_in(
    live_client: httpx.AsyncClient, factory: OperatorFactory
) -> None:
    admin = await admin_headers(live_client, factory)

    created = await live_client.post(
        "/api/v1/admin/businesses",
        json={"name": "  Grand Hotel  ", "owner": OWNER},
        headers=admin,
    )
    assert created.status_code == 201, created.text
    business = created.json()
    assert business["name"] == "Grand Hotel"
    assert [o["email"] for o in business["operators"]] == [OWNER["email"]]
    assert business["profiles"] == []

    owner = await _operator_headers(live_client, OWNER["email"], OWNER["password"])
    assert (await live_client.get("/api/v1/profiles", headers=owner)).json() == []

    listed = (await live_client.get("/api/v1/admin/businesses", headers=admin)).json()
    assert [(b["name"], b["operators"], b["profiles"]) for b in listed] == [("Grand Hotel", 1, 0)]

    # The same email can't own a second account; nothing half-made is left behind.
    again = await live_client.post(
        "/api/v1/admin/businesses", json={"name": "Copy", "owner": OWNER}, headers=admin
    )
    assert again.status_code == 409
    weak = await live_client.post(
        "/api/v1/admin/businesses",
        json={"name": "Weak", "owner": {**OWNER, "email": "x@weak.example.com", "password": "1"}},
        headers=admin,
    )
    assert weak.status_code == 422
    names = [
        b["name"] for b in (await live_client.get("/api/v1/admin/businesses", headers=admin)).json()
    ]
    assert names == ["Grand Hotel"]


async def test_admin_deactivates_and_unlocks_operators(
    live_client: httpx.AsyncClient, factory: OperatorFactory
) -> None:
    admin = await admin_headers(live_client, factory)
    operator = await factory.operator("owner@grand.example.com")
    owner = await _operator_headers(live_client, "owner@grand.example.com", DEFAULT_PASSWORD)

    off = await live_client.patch(
        f"/api/v1/admin/operators/{operator.id}", json={"is_active": False}, headers=admin
    )
    assert off.status_code == 200 and off.json()["is_active"] is False
    # Their open session ends at once (FR-01-04).
    assert (await live_client.get("/api/v1/auth/me", headers=owner)).status_code == 401

    on = await live_client.patch(
        f"/api/v1/admin/operators/{operator.id}",
        json={"is_active": True, "unlock": True},
        headers=admin,
    )
    assert on.json()["is_active"] is True
    await _operator_headers(live_client, "owner@grand.example.com", DEFAULT_PASSWORD)

    staff = await live_client.post(
        f"/api/v1/admin/businesses/{operator.tenant_id}/operators",
        json={"email": "ali@grand.example.com", "full_name": "Ali", "password": "temp-pass-456"},
        headers=admin,
    )
    assert staff.status_code == 201
    assert staff.json()["tenant_id"] == str(operator.tenant_id)


async def test_a_business_can_start_with_an_assistant(
    live_client: httpx.AsyncClient, factory: OperatorFactory
) -> None:
    admin = await admin_headers(live_client, factory)
    template = await live_client.get("/api/v1/admin/templates/restaurant", headers=admin)
    assert template.status_code == 200
    profile = {**template.json(), "name": "Corner Cafe"}

    created = await live_client.post(
        "/api/v1/admin/businesses",
        json={"name": "Corner Cafe", "owner": OWNER, "profile": profile},
        headers=admin,
    )
    assert created.status_code == 201, created.text
    assert [(p["name"], p["domain"]) for p in created.json()["profiles"]] == [
        ("Corner Cafe", "restaurant")
    ]
    # It belongs to the new owner, and a broken one is refused before anything is made.
    owner = await _operator_headers(live_client, OWNER["email"], OWNER["password"])
    assert len((await live_client.get("/api/v1/profiles", headers=owner)).json()) == 1
    refused = await live_client.post(
        "/api/v1/admin/businesses",
        json={
            "name": "Broken",
            "owner": {**OWNER, "email": "b@broken.example.com"},
            "profile": {**profile, "services": []},
        },
        headers=admin,
    )
    assert refused.status_code == 422
    assert len((await live_client.get("/api/v1/admin/businesses", headers=admin)).json()) == 1
    # Operators have their own way to the templates; this one is for administrators.
    assert (
        await live_client.get("/api/v1/admin/templates/hotel", headers=owner)
    ).status_code == 401


async def test_admin_helps_someone_who_forgot_their_password(
    live_client: httpx.AsyncClient, factory: OperatorFactory, clock: FakeClock
) -> None:
    admin = await admin_headers(live_client, factory)
    operator = await factory.operator("owner@grand.example.com")
    open_session = await _operator_headers(live_client, operator.email, DEFAULT_PASSWORD)
    for _ in range(5):
        await live_client.post(
            "/api/v1/auth/login", json={"email": operator.email, "password": "wrong-password"}
        )

    async def staff() -> dict[str, object]:
        detail = await live_client.get(
            f"/api/v1/admin/businesses/{operator.tenant_id}", headers=admin
        )
        found: dict[str, object] = detail.json()["operators"][0]
        return found

    assert (await staff())["locked_until"] is not None
    url = f"/api/v1/admin/operators/{operator.id}"
    short = await live_client.patch(url, json={"password": "short"}, headers=admin)
    assert short.status_code == 422
    assert (await staff())["locked_until"] is not None

    changed = await live_client.patch(url, json={"password": "a-new-password"}, headers=admin)
    assert changed.status_code == 200
    assert changed.json()["locked_until"] is None
    # Whoever was logged in with the old password is out; only the new one works.
    assert (await live_client.get("/api/v1/auth/me", headers=open_session)).status_code == 401
    old = await live_client.post(
        "/api/v1/auth/login", json={"email": operator.email, "password": DEFAULT_PASSWORD}
    )
    assert old.status_code == 401
    await _operator_headers(live_client, operator.email, "a-new-password")


async def test_overview_counts_and_reports_services_without_secrets(
    live_client: httpx.AsyncClient,
    factory: OperatorFactory,
    db: AsyncSession,
    clock: FakeClock,
) -> None:
    admin = await admin_headers(live_client, factory)
    tenant = await factory.tenant("Spice Route")
    await factory.operator("owner@spice.example.com", tenant=tenant)
    profile = await ProfileService(db, clock).create(tenant.id, load_example(Domain.RESTAURANT))

    async def unreachable() -> int:
        listed = (await live_client.get("/api/v1/admin/businesses", headers=admin)).json()
        return int(listed[0]["unreachable_profiles"])

    assert await unreachable() == 1
    number = await live_client.post(
        f"/api/v1/admin/profiles/{profile.id}/phone-numbers",
        json={"number": "+14155550123"},
        headers=admin,
    )
    assert number.status_code == 201
    assert await unreachable() == 0

    overview = await live_client.get("/api/v1/admin/overview", headers=admin)
    assert overview.status_code == 200
    body = overview.json()
    assert body["counts"]["businesses"] == 1
    assert body["counts"]["profiles"] == 1
    assert body["counts"]["phone_numbers"] == 1
    assert {s["key"] for s in body["services"]} >= {"llm", "twilio", "stt", "tts", "email"}
    assert "sk-" not in overview.text  # keys are reported as set or not, never shown

    detail = (await live_client.get(f"/api/v1/admin/businesses/{tenant.id}", headers=admin)).json()
    assert detail["profiles"][0]["phone_numbers"][0]["number"] == "+14155550123"
