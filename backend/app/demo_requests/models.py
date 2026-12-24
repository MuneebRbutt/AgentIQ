"""Demo requests from the landing page (ADR-0016).

They belong to the platform, not to a tenant: whoever asks isn't a customer yet. Only
administrators can read them.
"""

import uuid

from sqlalchemy import CheckConstraint, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.types import CreatedAtMixin, Timestamp, UUIDPrimaryKeyMixin


class DemoRequest(UUIDPrimaryKeyMixin, CreatedAtMixin, Base):
    __tablename__ = "demo_requests"
    __table_args__ = (
        Index("ix_demo_requests_status_created", "status", "created_at"),
        CheckConstraint("status IN ('new', 'handled')", name="known_status"),
    )

    name: Mapped[str] = mapped_column(String(200))
    business_name: Mapped[str] = mapped_column(String(200))
    business_type: Mapped[str] = mapped_column(String(40))
    contact: Mapped[str] = mapped_column(String(320))  # an email address or a phone number
    message: Mapped[str | None] = mapped_column(String(1000))
    status: Mapped[str] = mapped_column(String(20))
    note: Mapped[str | None] = mapped_column(String(1000))  # the team's own
    handled_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("platform_admins.id", ondelete="SET NULL")
    )
    handled_at: Mapped[Timestamp | None]
