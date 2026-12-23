"""Exercise a PostgreSQL backup using only a disposable local cluster."""

import os
import subprocess
import tempfile
from pathlib import Path
from uuid import uuid4

import psycopg
from psycopg import sql


def snapshot(db):
    return {
        table: db.execute(
            sql.SQL("SELECT * FROM {} ORDER BY 1").format(sql.Identifier(table))
        ).fetchall()
        for table in (
            "alembic_version",
            "pages",
            "page_images",
            "page_media",
            "members",
            "activity",
        )
    }


def main():
    if os.getenv("PGHOST") != "127.0.0.1" or any(
        os.getenv(k) for k in ("PGHOSTADDR", "PGSERVICE")
    ):
        raise SystemExit("Use PGHOST=127.0.0.1 and a disposable local cluster")
    source = "nexus_test"
    target = "drill_" + uuid4().hex[:12]
    with tempfile.TemporaryDirectory() as folder:
        archive = Path(folder) / "backup.dump"
        with psycopg.connect(dbname=source, autocommit=True) as db:
            before = snapshot(db)
            if {row[0] for row in before["pages"]} != {
                "home",
                "about",
                "projects",
                "team",
                "events",
                "contact",
            }:
                raise RuntimeError("Expected six migrated pages")
            subprocess.run(
                [
                    "pg_dump",
                    "-Fc",
                    "-f",
                    str(archive),
                    "--exclude-table-data=public.sessions",
                    "--exclude-table-data=public.login_limits",
                    "-d",
                    source,
                ],
                check=True,
            )
            db.execute(
                sql.SQL("CREATE DATABASE {} TEMPLATE template0").format(
                    sql.Identifier(target)
                )
            )
        subprocess.run(
            [
                "pg_restore",
                "--exit-on-error",
                "--single-transaction",
                "--no-owner",
                "--no-privileges",
                "-d",
                target,
                str(archive),
            ],
            check=True,
        )
        with psycopg.connect(dbname=target) as restored:
            if (
                snapshot(restored) != before
                or restored.execute("SELECT 1 FROM sessions").fetchone()
                or restored.execute("SELECT 1 FROM login_limits").fetchone()
            ):
                raise RuntimeError("Restored data mismatch")
        print(target)


if __name__ == "__main__":
    main()
