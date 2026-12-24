"""Demo requests from the landing page, and the admin console's list (ADR-0016)."""

from collections.abc import AsyncIterator
from typing import Any

import httpx
import pytest
from fastapi import FastAPI
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.demo_requests.models import DemoRequest
from tests.integration.conftest import DEFAULT_PASSWORD, OperatorFactory, admin_headers

pytestmark = pytest.mark.integration

URL = "/api/v1/demo-requests"
ADMIN_URL = "/api/v1/admin/demo-requests"
FORM = {
    "name": "Sana Tariq",
    "business_name": "City Clinic",
    "business_type": "clinic",
    "contact": "sana@cityclinic.example.com",
}


@pytest.fixture(autouse=True)
async def _no_earlier_requests(live_app: FastAPI) -> AsyncIterator[None]:
    """The limits are counted in Redis, which tests share with development."""

    async def forget() -> None:
        keys = [key async for key in live_app.state.redis.scan_iter("demo:*")]
        if keys:
            await live_app.state.redis.delete(*keys)

    await forget()
    yield
    await forget()


async def _saved(db: AsyncSession) -> int:
    return int(await db.scalar(select(func.count()).select_from(DemoRequest)) or 0)


async def test_a_request_reaches_the_team_and_is_worked_off(
    live_client: httpx.AsyncClient, factory: OperatorFactory, db: AsyncSession
) -> None:
    sent = await live_client.post(URL, json=FORM)
    assert sent.status_code == 202 and sent.json() == {"received": True}
    # The same person sending the form again corrects it; it doesn't become two requests.
    again = {**FORM, "contact": "Sana@CityClinic.example.com", "message": "After 5 pm please"}
    assert (await live_client.post(URL, json=again)).status_code == 202

    admin = await admin_headers(live_client, factory)
    [request] = (await live_client.get(ADMIN_URL, headers=admin)).json()
    assert request["business_name"] == "City Clinic" and request["status"] == "new"
    assert request["message"] == "After 5 pm please"
    overview = (await live_client.get("/api/v1/admin/overview", headers=admin)).json()
    assert overview["counts"]["new_demo_requests"] == 1

    done = await live_client.patch(
        f"{ADMIN_URL}/{request['id']}",
        json={"status": "handled", "note": "Called, demo on Friday"},
        headers=admin,
    )
    assert done.json()["status"] == "handled" and done.json()["handled_at"]
    assert (await live_client.get(ADMIN_URL, params={"status": "new"}, headers=admin)).json() == []
    # Writing again later is a new request.
    await live_client.post(URL, json=FORM)
    assert await _saved(db) == 2


async def test_only_administrators_can_read_requests(
    live_client: httpx.AsyncClient, factory: OperatorFactory
) -> None:
    await factory.operator("owner@grand.example.com")
    login = await live_client.post(
        "/api/v1/auth/login",
        json={"email": "owner@grand.example.com", "password": DEFAULT_PASSWORD},
    )
    owner = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert (await live_client.get(ADMIN_URL)).status_code == 401
    assert (await live_client.get(ADMIN_URL, headers=owner)).status_code == 401


@pytest.mark.parametrize(
    "change",
    [{"contact": "call me"}, {"name": "  "}, {"business_type": "spaceport"}, {"admin": True}],
)
async def test_unusable_requests_are_refused(
    live_client: httpx.AsyncClient, db: AsyncSession, change: dict[str, Any]
) -> None:
    assert (await live_client.post(URL, json={**FORM, **change})).status_code == 422
    assert await _saved(db) == 0


async def test_scripts_and_floods_are_kept_out(
    live_client: httpx.AsyncClient, db: AsyncSession
) -> None:
    script = await live_client.post(URL, json={**FORM, "website": "http://spam.example.com"})
    assert script.status_code == 202 and await _saved(db) == 0  # looks fine, saves nothing

    answers = [
        (await live_client.post(URL, json={**FORM, "contact": f"p{n}@x.example.com"})).status_code
        for n in range(6)
    ]
    assert answers == [202] * 5 + [429]
    assert await _saved(db) == 5
