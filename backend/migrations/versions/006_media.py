"""Clips and extra photos that event details point to by id."""

from alembic import op

revision = "006"
down_revision = "005"


def upgrade():
    op.execute("""
        CREATE TABLE page_media (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            slug text NOT NULL REFERENCES pages(slug) ON DELETE CASCADE,
            media_type text NOT NULL
                CHECK (media_type IN ('image/webp', 'video/mp4', 'video/webm')),
            content bytea NOT NULL CHECK (octet_length(content) <= 6291456),
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    # Clips are compressed already. Stored plainly, a byte range is cheap to read.
    op.execute("ALTER TABLE page_media ALTER COLUMN content SET STORAGE EXTERNAL")
    op.execute("CREATE INDEX page_media_slug ON page_media (slug)")


def downgrade():
    op.execute("DROP TABLE page_media")
