"""Persist a dedicated test wallet separately from the site account."""
from alembic import op
import sqlalchemy as sa

revision = "b7d21be905ac"
down_revision = "a6c80df104bd"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "development_wallets",
        sa.Column("name", sa.String(), primary_key=True),
        sa.Column("address_wallet", sa.String(), nullable=False, unique=True),
        sa.Column("key_private_wallet", sa.String(), nullable=False),
    )


def downgrade():
    op.drop_table("development_wallets")
