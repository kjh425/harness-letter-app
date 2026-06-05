from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

from app.letters import to_detail


def make_letter(unlock_at):
    return SimpleNamespace(
        id="letter-1",
        title="Future me",
        body="hidden body",
        unlock_at=unlock_at,
        created_at=datetime(2026, 1, 1, tzinfo=UTC),
    )


def test_locked_letter_detail_hides_body():
    now = datetime(2026, 1, 1, tzinfo=UTC)
    letter = make_letter(now + timedelta(days=1))

    detail = to_detail(letter, now)

    assert detail.is_unlocked is False
    assert detail.body is None


def test_unlocked_letter_detail_includes_body():
    now = datetime(2026, 1, 2, tzinfo=UTC)
    letter = make_letter(now - timedelta(seconds=1))

    detail = to_detail(letter, now)

    assert detail.is_unlocked is True
    assert detail.body == "hidden body"
