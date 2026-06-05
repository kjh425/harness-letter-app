from datetime import UTC, datetime

from app.models import Letter
from app.schemas import LetterDetail, LetterListItem


def utc_now() -> datetime:
    return datetime.now(UTC)


def is_unlocked(letter: Letter, now: datetime | None = None) -> bool:
    current = now or utc_now()
    unlock_at = letter.unlock_at
    if unlock_at.tzinfo is None:
        unlock_at = unlock_at.replace(tzinfo=UTC)
    return unlock_at <= current


def to_list_item(letter: Letter, now: datetime | None = None) -> LetterListItem:
    return LetterListItem(
        id=letter.id,
        title=letter.title,
        unlock_at=letter.unlock_at,
        created_at=letter.created_at,
        is_unlocked=is_unlocked(letter, now),
    )


def to_detail(letter: Letter, now: datetime | None = None) -> LetterDetail:
    unlocked = is_unlocked(letter, now)
    return LetterDetail(
        id=letter.id,
        title=letter.title,
        unlock_at=letter.unlock_at,
        created_at=letter.created_at,
        is_unlocked=unlocked,
        body=letter.body if unlocked else None,
    )

