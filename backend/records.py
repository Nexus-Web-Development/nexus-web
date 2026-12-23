"""Typed details stored next to each structured page entry.

`pages.items` keeps the entry's name or caption. `pages.details` holds one
record per entry in the same order, so existing text never has to move.
"""

import re
from datetime import date, datetime, timedelta, timezone
from typing import Annotated, Literal
from urllib.parse import urlsplit

from fastapi import HTTPException
from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    ValidationError,
    model_validator,
)

JAIPUR = timezone(timedelta(hours=5, minutes=30))


def check_when(value: str) -> str:
    """Accept a month, a date, or a date and time with an explicit offset."""
    if re.fullmatch(r"\d{4}-\d{2}", value):
        return date.fromisoformat(value + "-01").isoformat()[:7]
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return date.fromisoformat(value).isoformat()
    moment = datetime.fromisoformat(value)
    if moment.tzinfo is None:
        raise ValueError("Include the time zone, for example +05:30")
    try:
        moment = moment.astimezone(JAIPUR)
    except OverflowError:
        raise ValueError("Use a realistic year") from None
    return moment.isoformat(timespec="minutes")


def check_url(value: str) -> str:
    parts = urlsplit(value)
    if (
        parts.scheme not in ("http", "https")
        or not parts.hostname
        or parts.username is not None
        or re.search(r"[\s\\]", value)
    ):
        raise ValueError("Use a full https:// link")
    return value


When = Annotated[str, Field(max_length=40), AfterValidator(check_when)]
Url = Annotated[str, Field(max_length=500), AfterValidator(check_url)]
Label = Annotated[str, Field(min_length=1, max_length=120)]
Summary = Annotated[str, Field(min_length=1, max_length=1500)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    archived: bool = False


class AboutEntry(Record):
    # Older About pages store their activities as plain text.
    kind: Literal["activity", "achievement", "goal"] = "activity"
    summary: Summary | None = None


class Event(Record):
    starts_at: When | None = None
    ends_at: When | None = None
    venue: Label | None = None
    summary: Summary | None = None
    registration_url: Url | None = None
    # Ids from page_media. The poster stays in the page's `images`.
    video: Annotated[int, Field(ge=1, le=2147483647)] | None = None
    photos: list[Annotated[int, Field(ge=1, le=2147483647)]] = Field(
        default_factory=list, max_length=8
    )
    recap_url: Url | None = None
    # A small puzzle on the page. The code is public, so never hide a secret
    # or a prize behind it.
    lock_clue: Annotated[str, Field(min_length=1, max_length=200)] | None = None
    lock_code: Annotated[str, Field(pattern=r"^[0-9]{3,5}$")] | None = None
    lock_reward: Annotated[str, Field(min_length=1, max_length=300)] | None = None

    @model_validator(mode="after")
    def check_event(self):
        if bool(self.lock_clue) != bool(self.lock_code):
            raise ValueError("The puzzle needs both a clue and a code")
        if not self.ends_at:
            return self
        if not self.starts_at:
            raise ValueError("Add a start before an end")
        # Both values are ISO strings in Jaipur time, so text order is time
        # order. Compare only as far as both of them go.
        size = min(len(self.starts_at), len(self.ends_at))
        if self.ends_at[:size] < self.starts_at[:size]:
            raise ValueError("The event ends before it starts")
        return self


class Link(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)
    label: Annotated[str, Field(min_length=1, max_length=60)]
    url: Url


class Project(Record):
    status: Literal["Planned", "In progress", "Testing", "Completed"] | None = None
    area: Label | None = None
    summary: Summary | None = None
    links: list[Link] = Field(default_factory=list, max_length=5)


class Member(Record):
    role: Label | None = None
    group: Literal["executive", "core", "head", "web", "member"] | None = None
    # A stock portrait stands in until the member's own photo is uploaded.
    placeholder: bool = False


SCHEMAS = {"about": AboutEntry, "events": Event, "projects": Project, "team": Member}


def check_details(slug, entries, details, previous):
    """Validate one record per entry and return compact values to store."""
    if details == [] and not entries:
        return []  # The editor deleted every entry.
    if not details:
        # An editor that does not know about records must not erase them or
        # bring archived entries back.
        if any(previous):
            raise HTTPException(422, "Send details for each entry")
        return []
    if slug not in SCHEMAS or len(details) != len(entries):
        raise HTTPException(422, "Details must match entries")
    records = []
    for index, detail in enumerate(details):
        try:
            record = SCHEMAS[slug].model_validate(detail)
        except ValidationError as error:
            problem = error.errors(include_url=False, include_context=False)[0]
            field = ".".join(map(str, problem["loc"]))
            message = problem["msg"].removeprefix("Value error, ")
            raise HTTPException(
                422, {"entry": index, "field": field, "message": message}
            ) from None
        records.append(record.model_dump(exclude_defaults=True))
    return records if any(records) else []


def public(page):
    """Leave archived entries, their photos and their details out."""
    details = page["details"]
    keep = [i for i, detail in enumerate(details) if not detail.get("archived")]
    if len(keep) == len(details):
        return page
    return {
        **page,
        **{
            key: [page[key][i] for i in keep] if page[key] else []
            for key in ("items", "images", "details")
        },
    }
