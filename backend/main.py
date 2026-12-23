import os
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from psycopg.types.json import Jsonb
from pydantic import BaseModel, ConfigDict, Field

from access import DB, User, can_publish, log, read_only, router
from images import save_images
from media import keep_media
from media import router as media_router
from records import check_details, public

load_dotenv()


async def check_write_access(request: Request):
    if request.method not in ("GET", "HEAD", "OPTIONS") and read_only():
        raise HTTPException(503, "Editing is temporarily paused")


app = FastAPI(title="Nexus MUJ", dependencies=[Depends(check_write_access)])
app.include_router(router)
app.include_router(media_router)
if origin := os.getenv("FRONTEND_ORIGIN"):
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[origin],
        allow_methods=["GET", "PUT", "POST"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["Retry-After"],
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
    details: list[dict] | None = Field(default=None, max_length=100)
    version: int = Field(ge=1, le=2147483647)


@app.get("/api/health")
def health(db: DB):
    db.execute("SELECT version FROM pages LIMIT 1")
    return {"status": "ok"}


def find_page(slug, db):
    page = db.execute(
        "SELECT title, description, items, images, details, version FROM pages WHERE slug = %s",
        (slug,),
    ).fetchone()
    if not page:
        raise HTTPException(404, "Unknown page")
    return page


@app.get("/api/pages/{slug}", response_model=Page)
def read_page(slug: str, db: DB):
    return public(find_page(slug, db))


@app.get("/api/admin/pages/{slug}", response_model=Page)
def read_full_page(slug: str, db: DB, user: User):
    """Archived entries included. Publish what this returns, not the public page."""
    if user["role"] == "editor" and slug not in user["sections"]:
        raise HTTPException(403)
    return find_page(slug, db)


@app.put("/api/pages/{slug}", response_model=Page)
def publish_page(slug: str, page: Page, db: DB, user: User):
    if not can_publish(user, slug):
        raise HTTPException(403)
    current = db.execute(
        "SELECT images, details, version FROM pages WHERE slug=%s FOR UPDATE", (slug,)
    ).fetchone()
    if not current:
        raise HTTPException(404, "Unknown page")
    if current["version"] != page.version:
        raise HTTPException(409, "Page changed. Reload before publishing.")
    details = check_details(slug, page.items, page.details, current["details"])
    images = save_images(db, slug, page.items, page.images, current["images"])
    if slug == "events":
        keep_media(db, slug, details)
    log(db, user["email"], "Published", f"{slug} · revision {page.version + 1}")
    return db.execute(
        """
        UPDATE pages SET title = %s, description = %s, items = %s, images = %s,
            details = %s, version = version + 1
        WHERE slug = %s
        RETURNING title, description, items, images, details, version
    """,
        (page.title, page.description, page.items, images, Jsonb(details), slug),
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
