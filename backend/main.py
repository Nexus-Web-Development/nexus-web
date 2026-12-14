import os
import secrets
from typing import Annotated

import psycopg
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from psycopg.rows import dict_row
from pydantic import BaseModel, ConfigDict, Field

from images import save_images

load_dotenv()
app = FastAPI(title="Nexus MUJ")
if origin := os.getenv("FRONTEND_ORIGIN"):
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[origin],
        allow_methods=["GET", "PUT"],
        allow_headers=["Authorization", "Content-Type"],
    )


class Page(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=3000)
    items: list[Annotated[str, Field(min_length=1, max_length=500)]] = Field(
        max_length=100
    )
    images: list[int | Annotated[str, Field(max_length=1500000)] | None] = Field(
        default_factory=list, max_length=100
    )
    version: int = Field(ge=1, le=2147483647)


def database():
    with psycopg.connect(
        os.environ["DATABASE_URL"], row_factory=dict_row, connect_timeout=5
    ) as conn:
        yield conn


def require_editor(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
):
    token = os.getenv("ADMIN_TOKEN", "").strip()
    if len(token) < 32:
        raise HTTPException(503, "Editing disabled")
    if not secrets.compare_digest(credentials.credentials.encode(), token.encode()):
        raise HTTPException(
            401, "Invalid editor token", headers={"WWW-Authenticate": "Bearer"}
        )


DB = Annotated[psycopg.Connection, Depends(database)]


@app.get("/api/health")
def health(db: DB):
    db.execute("SELECT version FROM pages LIMIT 1")
    return {"status": "ok"}


@app.get("/api/pages/{slug}", response_model=Page)
def read_page(slug: str, db: DB):
    page = db.execute(
        "SELECT title, description, items, images, version FROM pages WHERE slug = %s",
        (slug,),
    ).fetchone()
    if not page:
        raise HTTPException(404, "Unknown page")
    return page


@app.put(
    "/api/pages/{slug}", dependencies=[Depends(require_editor)], response_model=Page
)
def publish_page(slug: str, page: Page, db: DB):
    current = db.execute(
        "SELECT images, version FROM pages WHERE slug=%s FOR UPDATE", (slug,)
    ).fetchone()
    if not current:
        raise HTTPException(404, "Unknown page")
    if current["version"] != page.version:
        raise HTTPException(409, "Page changed. Reload before publishing.")
    images = save_images(db, slug, page.items, page.images, current["images"])
    return db.execute(
        """
        UPDATE pages SET title = %s, description = %s, items = %s, images = %s, version = version + 1
        WHERE slug = %s
        RETURNING title, description, items, images, version
    """,
        (page.title, page.description, page.items, images, slug),
    ).fetchone()


@app.get("/api/images/{image_id}")
def read_image(image_id: int, db: DB):
    row = db.execute(
        "SELECT content FROM page_images WHERE id=%s", (image_id,)
    ).fetchone()
    if not row:
        raise HTTPException(404, "Image removed")
    return Response(
        bytes(row["content"]),
        media_type="image/webp",
        headers={
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
        },
    )
