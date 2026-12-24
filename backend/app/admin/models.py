"""Platform administrators: the AgentIQ team, not a business (ADR-0015).

Administrators run the platform. They onboard businesses, assign phone numbers and email
addresses, and watch the shared services. They belong to no tenant, so they live in their
own tables and log in through their own endpoint; an operator account can never become an
administrator by changing a column.
"""

import uuid

from sqlalchemy import Boolean, CheckConstraint, ForeignKey, Index, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import CreatedAtMixin, Timestamp, UUIDPrimaryKeyMixin


class PlatformAdmin(UUIDPrimaryKeyMixin, CreatedAtMixin, Base):
    __tablename__ = "platform_admins"
    __table_args__ = (
        Index("uq_platform_admins_email", "email", unique=True),
        CheckConstraint("email = lower(email)", name="email_lowercase"),
    )

    email: Mapped[str] = mapped_column(String(320))
    full_name: Mapped[str] = mapped_column(String(200))
    password_hash: Mapped[str] = mapped_column(String(100))
    is_active: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))

    failed_login_attempts: Mapped[int] = mapped_column(server_default=text("0"))
    locked_until: Mapped[Timestamp | None]
    last_login_at: Mapped[Timestamp | None]


class AdminSession(UUIDPrimaryKeyMixin, CreatedAtMixin, Base):
    """Server-side record behind each admin access token; revoking it ends the session."""

    __tablename__ = "admin_sessions"

    admin_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("platform_admins.id", ondelete="CASCADE"), index=True
    )
    expires_at: Mapped[Timestamp]
    revoked_at: Mapped[Timestamp | None]
    last_seen_at: Mapped[Timestamp] = mapped_column(server_default=func.now())

    admin: Mapped[PlatformAdmin] = relationship(lazy="raise")
