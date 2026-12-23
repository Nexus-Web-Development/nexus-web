"""Clips and extra photos for events.

The editor uploads each file first and publishes its id with the event.
Publishing removes files that no entry uses any more.
"""

import base64
import re
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from access import DB, User, can_publish
from images import compress_image

MAX_FILE = 6 * 1024 * 1024
MAX_TOTAL = 120 * 1024 * 1024
IMAGES = {"image/webp", "image/jpeg", "image/png"}

router = APIRouter()


async def read_file(request: Request) -> bytes:
    content = bytearray()
    async for chunk in request.stream():
        content += chunk
        if len(content) > MAX_FILE:
            raise HTTPException(413, "File too large")
    return bytes(content)


def video_type(content: bytes) -> str | None:
    """Trust the first bytes, not the name the browser gave the file."""
    if content[4:8] == b"ftyp" and content[8:12] != b"qt  ":
        return "video/mp4"
    if content[:4] == b"\x1a\x45\xdf\xa3":
        return "video/webm"
    return None


# `user` comes before `content`, so a stranger is refused before the upload.
@router.post("/api/pages/{slug}/media", status_code=201)
def upload(
    slug: str,
    request: Request,
    db: DB,
    user: User,
    content: Annotated[bytes, Depends(read_file)],
):
    if not can_publish(user, slug):
        raise HTTPException(403)
    if slug != "events":
        raise HTTPException(422, "This page has no clips")
    kind = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if kind in IMAGES:
        encoded = base64.b64encode(content).decode()
        content = compress_image(f"data:{kind};base64,{encoded}")
        kind = "image/webp"
    else:
        kind = video_type(content)
        if not kind:
            raise HTTPException(422, "Use an MP4 or WebM clip")
    # The lock keeps two uploads from passing the limit together.
    db.execute("SELECT 1 FROM pages WHERE slug=%s FOR UPDATE", (slug,))
    used = db.execute(
        "SELECT coalesce(sum(octet_length(content)), 0) AS size FROM page_media WHERE slug=%s",
        (slug,),
    ).fetchone()["size"]
    if used + len(content) > MAX_TOTAL:
        raise HTTPException(413, "Clip storage is full. Remove an old clip first")
    return db.execute(
        "INSERT INTO page_media(slug, media_type, content) VALUES (%s,%s,%s) RETURNING id",
        (slug, kind, content),
    ).fetchone()


def used_media(details):
    videos = {d["video"] for d in details if d.get("video")}
    photos = {id for d in details for id in d.get("photos", [])}
    return videos, photos


def keep_media(db, slug, details):
    """Check that every id exists, then drop files nothing points to."""
    videos, photos = used_media(details)
    stored = {
        row["id"]: row["media_type"]
        for row in db.execute(
            "SELECT id, media_type FROM page_media WHERE slug=%s", (slug,)
        )
    }
    for ids, prefix in ((videos, "video/"), (photos, "image/")):
        if any(not stored.get(id, "").startswith(prefix) for id in ids):
            raise HTTPException(422, "Unknown clip or photo")
    # Fresh files can belong to a colleague who has not published yet.
    db.execute(
        """DELETE FROM page_media WHERE slug=%s AND NOT id = ANY(%s)
        AND created_at < now() - interval '1 hour'""",
        (slug, list(videos | photos)),
    )


def byte_range(header: str | None, size: int):
    """First and last byte asked for, or None to send the whole file."""
    match = re.fullmatch(r"bytes=(\d*)-(\d*)", (header or "").strip())
    if not match or match.groups() == ("", ""):
        return None
    first, last = match.groups()
    if not first:
        start, end = max(0, size - int(last)), size - 1
    else:
        start, end = int(first), min(int(last or size - 1), size - 1)
    if start > end or start >= size:
        raise HTTPException(416, headers={"Content-Range": f"bytes */{size}"})
    return start, end


@router.get("/api/media/{media_id}")
def read_media(media_id: int, request: Request, db: DB):
    row = db.execute(
        "SELECT media_type, octet_length(content) AS size FROM page_media WHERE id=%s",
        (media_id,),
    ).fetchone()
    if not row:
        raise HTTPException(404, "File removed")
    # Safari plays a clip only from a server that answers byte ranges.
    part = byte_range(request.headers.get("range"), row["size"])
    start, end = part or (0, row["size"] - 1)
    content = db.execute(
        "SELECT substring(content FROM %s FOR %s) AS part FROM page_media WHERE id=%s",
        (start + 1, end - start + 1, media_id),
    ).fetchone()["part"]
    headers = {
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
    }
    if part:
        headers["Content-Range"] = f"bytes {start}-{end}/{row['size']}"
    return Response(
        bytes(content),
        status_code=206 if part else 200,
        media_type=row["media_type"],
        headers=headers,
    )
