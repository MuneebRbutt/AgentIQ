"""Saving demo requests, and the AgentIQ team working through them (ADR-0016)."""

import uuid

from redis.asyncio import Redis
from redis.exceptions import RedisError
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.clock import Clock
from app.core.config import Settings
from app.core.errors import NotFoundError, TooManyRequestsError
from app.core.logging import get_logger
from app.demo_requests.models import DemoRequest
from app.demo_requests.schemas import DemoRequestIn, DemoRequestUpdate, Status

log = get_logger(__name__)

DEMO_REQUEST_NOT_FOUND = "Demo request not found."
TOO_MANY = "You have sent several requests already. We'll be in touch soon."
_HOUR, _DAY = 3600, 24 * 3600


class DemoRequestService:
    def __init__(self, db: AsyncSession, redis: Redis, clock: Clock, settings: Settings) -> None:
        self._db = db
        self._redis = redis
        self._clock = clock
        self._settings = settings

    async def submit(self, body: DemoRequestIn, sender: str) -> None:
        """`sender`: the visitor's address, only used to slow down repeated requests."""
        limits = self._settings
        # The sender's address can be faked behind a proxy, so there is a limit for all, too.
        await self._limit(f"demo:from:{sender}", limits.demo_requests_per_hour, _HOUR)
        await self._limit("demo:all", limits.demo_requests_per_day, _DAY)
        # Sending the form twice updates the first request rather than adding another.
        waiting = await self._db.scalar(
            select(DemoRequest)
            .where(
                DemoRequest.status == "new", func.lower(DemoRequest.contact) == body.contact.lower()
            )
            .limit(1)
        )
        request = waiting or DemoRequest(status="new", created_at=self._clock.now())
        request.name = body.name
        request.business_name = body.business_name
        request.business_type = body.business_type
        request.contact = body.contact
        request.message = body.message or request.message
        self._db.add(request)
        await self._db.commit()
        log.info("demo_requested", demo_request_id=str(request.id), type=body.business_type)

    async def _limit(self, key: str, allowed: int, seconds: int) -> None:
        try:
            count = await self._redis.incr(key)
            if count == 1:
                await self._redis.expire(key, seconds)
        except RedisError as exc:  # Redis is only a cache; don't lose a request over it
            log.warning("demo_limit_unavailable", error=type(exc).__name__)
            return
        if count > allowed:
            raise TooManyRequestsError(TOO_MANY)

    async def list_requests(self, status: Status | None, limit: int) -> list[DemoRequest]:
        """Newest first."""
        statement = select(DemoRequest).order_by(DemoRequest.created_at.desc()).limit(limit)
        if status is not None:
            statement = statement.where(DemoRequest.status == status)
        return list(await self._db.scalars(statement))

    async def update(
        self, request_id: uuid.UUID, body: DemoRequestUpdate, admin_id: uuid.UUID
    ) -> DemoRequest:
        request = await self._db.get(DemoRequest, request_id)
        if request is None:
            raise NotFoundError(DEMO_REQUEST_NOT_FOUND)
        if body.note is not None:
            request.note = body.note or None
        if body.status is not None and body.status != request.status:
            handled = body.status == "handled"
            request.status = body.status
            request.handled_by = admin_id if handled else None
            request.handled_at = self._clock.now() if handled else None
        await self._db.commit()
        return request
