"""Demo requests: the landing page's form, and the admin console's list (ADR-0016).

POST  /demo-requests                 public
GET   /admin/demo-requests[?status=] administrators only
PATCH /admin/demo-requests/{id}      {"status": "handled", "note": "..."}
"""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, status

from app.admin.dependencies import CurrentAdmin
from app.core.clock import Clock, get_clock
from app.core.config import Settings, get_settings
from app.db.session import DbSession
from app.demo_requests.models import DemoRequest
from app.demo_requests.schemas import (
    DemoRequestIn,
    DemoRequestOut,
    DemoRequestReceived,
    DemoRequestUpdate,
    Status,
)
from app.demo_requests.service import DemoRequestService

router = APIRouter(tags=["demo requests"])


def get_demo_request_service(
    request: Request,
    db: DbSession,
    clock: Annotated[Clock, Depends(get_clock)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> DemoRequestService:
    return DemoRequestService(db, request.app.state.redis, clock, settings)


Service = Annotated[DemoRequestService, Depends(get_demo_request_service)]


@router.post(
    "/demo-requests",
    response_model=DemoRequestReceived,
    status_code=status.HTTP_202_ACCEPTED,
    responses={status.HTTP_429_TOO_MANY_REQUESTS: {"description": "Too many requests"}},
)
async def request_demo(
    body: DemoRequestIn, request: Request, service: Service
) -> DemoRequestReceived:
    if not body.website:  # scripts fill in the hidden field; don't tell them it was noticed
        await service.submit(body, request.client.host if request.client else "unknown")
    return DemoRequestReceived()


@router.get("/admin/demo-requests", response_model=list[DemoRequestOut])
async def list_demo_requests(
    _: CurrentAdmin,
    service: Service,
    status_filter: Annotated[Status | None, Query(alias="status")] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
) -> list[DemoRequest]:
    return await service.list_requests(status_filter, limit)


@router.patch(
    "/admin/demo-requests/{request_id}",
    response_model=DemoRequestOut,
    responses={status.HTTP_404_NOT_FOUND: {"description": "No such demo request"}},
)
async def update_demo_request(
    request_id: uuid.UUID, body: DemoRequestUpdate, admin: CurrentAdmin, service: Service
) -> DemoRequest:
    return await service.update(request_id, body, admin.admin_id)
