"""Keep image bytes separate from frequently refreshed page content."""

from alembic import op

revision = "002"
down_revision = "001"


def upgrade():
    op.execute("ALTER TABLE pages ADD COLUMN images integer[] NOT NULL DEFAULT '{}'")
    op.execute("""
        CREATE TABLE page_images (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            slug text NOT NULL REFERENCES pages(slug) ON DELETE CASCADE,
            content bytea NOT NULL CHECK (octet_length(content) <= 262144)
        )
    """)


def downgrade():
    op.execute("DROP TABLE page_images")
    op.execute("ALTER TABLE pages DROP COLUMN images")
