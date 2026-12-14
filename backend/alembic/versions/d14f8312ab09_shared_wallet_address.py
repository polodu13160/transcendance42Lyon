"""Allow several accounts to use the configured test wallet."""
from alembic import op
import sqlalchemy as sa

revision = "d14f8312ab09"
down_revision = "2238e5c19bc2"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_address_wallet_key")


def downgrade():
    duplicates = op.get_bind().execute(sa.text(
        "SELECT 1 FROM users WHERE address_wallet IS NOT NULL "
        "GROUP BY address_wallet HAVING count(*) > 1 LIMIT 1"
    )).first()
    if duplicates:
        raise RuntimeError("Shared wallets must be separated before restoring uniqueness")
    op.create_unique_constraint("users_address_wallet_key", "users", ["address_wallet"])
