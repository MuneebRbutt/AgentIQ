"""Phone calls happening right now on one of the caller's business profiles (FR-08-03).

GET /profiles/{id}/calls/live     to follow one, read its conversation (sessions.py)
"""

from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.api.v1.profiles import CurrentProfile
from app.channels.voice.live import LiveCallOut, LiveCallService
from app.core.clock import Clock, get_clock
from app.db.session import DbSession

router = APIRouter(prefix="/profiles/{profile_id}/calls", tags=["conversations"])


@router.get(
    "/live",
    response_model=list[LiveCallOut],
    responses={status.HTTP_404_NOT_FOUND: {"description": "No such profile in your business"}},
)
async def live_calls(
    profile: CurrentProfile, db: DbSession, clock: Annotated[Clock, Depends(get_clock)]
) -> list[LiveCallOut]:
    return await LiveCallService(db, clock).in_progress(profile)
