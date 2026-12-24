"""A fresh deployment gets its three example businesses once (FR-10-08, M12's live demos;
ADR-0012, ADR-0019)."""

import httpx
import pytest
from fastapi import FastAPI
from pydantic import SecretStr
from sqlalchemy import func, select

from app.auth.models import Operator
from app.cli import prepare
from app.core.config import Settings
from app.deployment import setup_demo
from app.profiles.models import BusinessProfile
from app.tenancy.models import Tenant

pytestmark = pytest.mark.integration

EMAIL = "demo@agentiq.test"
PASSWORD = "Demo-pass-2026!"  # a test value, not a credential


async def test_the_example_businesses_are_created_once_each_with_its_own_login(
    live_app: FastAPI, integration_settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    first = await setup_demo(integration_settings, EMAIL, PASSWORD)
    settings = integration_settings.model_copy(
        update={
            "demo_operator_email": EMAIL,
            "demo_operator_password": SecretStr("a-different-password-1"),
        }
    )
    await prepare(settings)  # as on every container start

    assert {business.name: business.email for business in first} == {
        "Grand Lahore Hotel": "demo+hotel@agentiq.test",
        "Spice Garden": "demo+restaurant@agentiq.test",
        "CareWell Family Clinic": "demo+clinic@agentiq.test",
    }
    assert all(business.created for business in first)
    assert capsys.readouterr().out.count("password unchanged") == 3
    async with live_app.state.session_factory() as db:
        for model in (Tenant, Operator, BusinessProfile):
            assert await db.scalar(select(func.count()).select_from(model)) == 3

    transport = httpx.ASGITransport(app=live_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://internal") as client:
        for business in first:
            login = await client.post(
                "/api/v1/auth/login", json={"email": business.email, "password": PASSWORD}
            )
            assert login.status_code == 200  # the first password still works
            headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
            # A login opens one business, and only that one (ADR-0019).
            seen = (await client.get("/api/v1/profiles", headers=headers)).json()
            assert [profile["name"] for profile in seen] == [business.name]


async def test_the_demo_administrator_is_created_once(
    live_app: FastAPI,
    live_client: httpx.AsyncClient,
    integration_settings: Settings,
    capsys: pytest.CaptureFixture[str],
) -> None:
    settings = integration_settings.model_copy(
        update={
            "demo_admin_email": "Team@AgentIQ.test",
            "demo_admin_password": SecretStr(PASSWORD),
        }
    )
    await prepare(settings)
    await prepare(settings)  # every container start; nothing changes the second time

    out = capsys.readouterr().out
    assert "created" in out and "already exists" in out
    login = await live_client.post(
        "/api/v1/admin/auth/login", json={"email": "team@agentiq.test", "password": PASSWORD}
    )
    assert login.status_code == 200
