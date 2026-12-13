from datetime import datetime, timedelta, timezone

from helpers import time_helper


def test_defaults_to_india_time_without_header(app):
    with app.test_request_context("/"):
        utc_now = datetime.now(timezone.utc).replace(tzinfo=None)
        diff = time_helper.local_now() - utc_now
        assert abs(diff - timedelta(hours=5, minutes=30)) < timedelta(seconds=5)


def test_uses_browser_timezone_header(app):
    with app.test_request_context("/", headers={"X-Timezone": "Europe/London"}):
        utc_now = datetime.now(timezone.utc).replace(tzinfo=None)
        # London is UTC+0 or UTC+1 depending on the season
        assert abs(time_helper.local_now() - utc_now) < timedelta(hours=1, seconds=5)


def test_invalid_timezone_falls_back_to_india(app):
    with app.test_request_context("/", headers={"X-Timezone": "Not/AZone"}):
        utc_now = datetime.now(timezone.utc).replace(tzinfo=None)
        diff = time_helper.local_now() - utc_now
        assert abs(diff - timedelta(hours=5, minutes=30)) < timedelta(seconds=5)


def test_local_today_rolls_over_at_local_midnight(app, monkeypatch):
    # 20:00 UTC on 13 Dec is 01:30 IST on 14 Dec: the user's "today" is the 14th.
    fixed = datetime(2026, 12, 13, 20, 0, tzinfo=timezone.utc)

    class FakeDatetime(datetime):
        @classmethod
        def now(cls, tz=None):
            return fixed if tz else fixed.replace(tzinfo=None)

    monkeypatch.setattr(time_helper, "datetime", FakeDatetime)
    with app.test_request_context("/", headers={"X-Timezone": "Asia/Kolkata"}):
        assert time_helper.local_today().isoformat() == "2026-12-14"
