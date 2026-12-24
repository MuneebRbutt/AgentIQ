"""Search one of the caller's business profiles (FR-08-03).

GET /profiles/{id}/search?q=ali
"""

from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.v1.profiles import CurrentProfile
from app.db.session import DbSession
from app.search.service import SearchOut, SearchService

router = APIRouter(prefix="/profiles/{profile_id}/search", tags=["search"])


@router.get(
    "",
    response_model=SearchOut,
    responses={status.HTTP_404_NOT_FOUND: {"description": "No such profile in your business"}},
)
async def search(
    profile: CurrentProfile,
    db: DbSession,
    q: Annotated[str, Query(min_length=2, max_length=100)],
) -> SearchOut:
    """Bookings (reference, name, phone), customers, conversations and document names."""
    return await SearchService(db).search(profile, q)
