import base64
from io import BytesIO

from fastapi import HTTPException
from PIL import Image


def compress_image(data: str) -> bytes:
    try:
        header, encoded = data.split(",", 1)
        if header not in (
            "data:image/webp;base64",
            "data:image/jpeg;base64",
            "data:image/png;base64",
        ):
            raise ValueError
        raw = base64.b64decode(encoded, validate=True)
        with Image.open(BytesIO(raw), formats=["PNG", "JPEG", "WEBP"]) as source:
            if max(source.size) > 1600 or getattr(source, "is_animated", False):
                raise ValueError
            image = source.convert("RGBA")
            image.thumbnail((1080, 1080))
            image.info.clear()
            for size in (1080, 768, 512):
                image.thumbnail((size, size))
                output = BytesIO()
                image.save(output, format="WEBP", quality=82)
                if output.tell() <= 262144:
                    return output.getvalue()
    except (ValueError, OSError, Image.DecompressionBombError, SyntaxError):
        raise HTTPException(422, "Invalid image") from None
    raise HTTPException(413, "Image too large")


def save_images(db, slug, entries, images, previous):
    if entries and not images and previous:
        raise HTTPException(422, "Send an image or null for each entry")
    if images and (
        slug not in {"team", "events", "projects"} or len(images) != len(entries)
    ):
        raise HTTPException(422, "Images must match entries")
    if sum(len(item) for item in images if isinstance(item, str)) > 6000000:
        raise HTTPException(413, "Publish fewer photos at once")
    ids = []
    for item in images:
        if isinstance(item, str):
            item = db.execute(
                "INSERT INTO page_images(slug, content) VALUES (%s,%s) RETURNING id",
                (slug, compress_image(item)),
            ).fetchone()["id"]
        elif item is not None and item not in previous:
            raise HTTPException(422, "Unknown image")
        ids.append(item)
    removed = set(previous) - set(ids) - {None}
    if removed:
        db.execute(
            "DELETE FROM page_images WHERE slug=%s AND id=ANY(%s)",
            (slug, list(removed)),
        )
    return ids if any(ids) else []
