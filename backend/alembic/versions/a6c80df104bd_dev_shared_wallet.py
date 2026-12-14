"""Allow explicitly marked development accounts to share a wallet.

Revision ID: a6c80df104bd
Revises: 2238e5c19bc2
"""

from alembic import op
import sqlalchemy as sa

revision = "a6c80df104bd"
down_revision = "2238e5c19bc2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("uses_shared_wallet", sa.Boolean(), server_default=sa.false(), nullable=False))
    op.drop_constraint("users_address_wallet_key", "users", type_="unique")
    op.create_index(
        "uq_users_individual_address_wallet", "users", ["address_wallet"],
        unique=True, postgresql_where=sa.text("uses_shared_wallet = false"),
    )


def downgrade() -> None:
    duplicate = op.get_bind().execute(sa.text(
        "SELECT 1 FROM users WHERE address_wallet IS NOT NULL "
        "GROUP BY address_wallet HAVING count(*) > 1 LIMIT 1"
    )).first()
    if duplicate:
        raise RuntimeError("Assign individual wallets or remove shared test accounts before downgrading")
    op.drop_index("uq_users_individual_address_wallet", table_name="users")
    op.create_unique_constraint("users_address_wallet_key", "users", ["address_wallet"])
    op.drop_column("users", "uses_shared_wallet")
