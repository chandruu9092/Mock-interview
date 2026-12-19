from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "service_routes",
        sa.Column("id", sa.Integer(), primary_key=True, index=True),
        sa.Column("service_name", sa.String(64), nullable=False, unique=True, index=True),
        sa.Column("base_url", sa.String(255), nullable=False),
    )


def downgrade():
    op.drop_table("service_routes")
