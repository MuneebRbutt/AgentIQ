"""live calls, summaries, shared phones and demo requests (ADR-0016)

Revision ID: 27c7808a0b70
Revises: 028f1f874054
Create Date: 2026-12-24 07:27:53.875746+00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "27c7808a0b70"
down_revision: str | None = "028f1f874054"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "demo_requests",
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("business_name", sa.String(length=200), nullable=False),
        sa.Column("business_type", sa.String(length=40), nullable=False),
        sa.Column("contact", sa.String(length=320), nullable=False),
        sa.Column("message", sa.String(length=1000), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("note", sa.String(length=1000), nullable=True),
        sa.Column("handled_by", sa.Uuid(), nullable=True),
        sa.Column("handled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "status IN ('new', 'handled')", name=op.f("ck_demo_requests_known_status")
        ),
        sa.ForeignKeyConstraint(
            ["handled_by"],
            ["platform_admins.id"],
            name=op.f("fk_demo_requests_handled_by_platform_admins"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_demo_requests")),
    )
    op.create_index(
        "ix_demo_requests_status_created", "demo_requests", ["status", "created_at"], unique=False
    )
    # A customer is now a phone number and a name; existing ones keep the name they have.
    op.add_column("customers", sa.Column("name_key", sa.String(length=200), nullable=True))
    op.execute(
        r"UPDATE customers SET name_key = regexp_replace(lower(trim(name)), '\s+', ' ', 'g')"
    )
    op.alter_column("customers", "name_key", nullable=False)
    op.drop_index(op.f("uq_customers_tenant_phone"), table_name="customers")
    op.create_index(
        "uq_customers_tenant_phone_name",
        "customers",
        ["tenant_id", "phone_key", "name_key"],
        unique=True,
    )
    op.add_column("interactions", sa.Column("customer_name", sa.String(length=200), nullable=True))
    op.add_column(
        "interactions",
        sa.Column(
            "summary", postgresql.JSONB(astext_type=sa.Text()), nullable=True
        ),
    )
    op.add_column(
        "voice_calls",
        sa.Column(
            "activity", sa.String(length=20), server_default=sa.text("'listening'"), nullable=False
        ),
    )
    op.add_column("voice_calls", sa.Column("heard", sa.Text(), nullable=True))
    op.add_column("voice_calls", sa.Column("transfer", sa.String(length=20), nullable=True))
    # Telling the customer when the business cancels is a new kind of message.
    op.drop_constraint(op.f("ck_follow_up_tasks_known_kind"), "follow_up_tasks", type_="check")
    op.create_check_constraint(
        op.f("ck_follow_up_tasks_known_kind"),
        "follow_up_tasks",
        "kind IN ('confirmation', 'reminder', 'feedback', 'escalation', 'cancellation')",
    )


def downgrade() -> None:
    op.execute("DELETE FROM follow_up_tasks WHERE kind = 'cancellation'")
    op.drop_constraint(op.f("ck_follow_up_tasks_known_kind"), "follow_up_tasks", type_="check")
    op.create_check_constraint(
        op.f("ck_follow_up_tasks_known_kind"),
        "follow_up_tasks",
        "kind IN ('confirmation', 'reminder', 'feedback', 'escalation')",
    )
    op.drop_column("voice_calls", "transfer")
    op.drop_column("voice_calls", "heard")
    op.drop_column("voice_calls", "activity")
    op.drop_column("interactions", "summary")
    op.drop_column("interactions", "customer_name")
    op.drop_index("uq_customers_tenant_phone_name", table_name="customers")
    # One customer per phone number again: the oldest keeps everyone's bookings.
    op.execute(
        """
        UPDATE bookings SET customer_id = keep.id
        FROM customers c
        JOIN (
            SELECT DISTINCT ON (tenant_id, phone_key) id, tenant_id, phone_key
            FROM customers ORDER BY tenant_id, phone_key, created_at, id
        ) keep ON keep.tenant_id = c.tenant_id AND keep.phone_key = c.phone_key
        WHERE bookings.customer_id = c.id AND keep.id <> c.id
        """
    )
    op.execute(
        """
        DELETE FROM customers c USING customers older
        WHERE older.tenant_id = c.tenant_id AND older.phone_key = c.phone_key
          AND (older.created_at, older.id) < (c.created_at, c.id)
        """
    )
    op.create_index(
        op.f("uq_customers_tenant_phone"), "customers", ["tenant_id", "phone_key"], unique=True
    )
    op.drop_column("customers", "name_key")
    op.drop_index("ix_demo_requests_status_created", table_name="demo_requests")
    op.drop_table("demo_requests")
