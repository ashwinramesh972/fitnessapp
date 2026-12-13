# helpers/time_helper.py
"""
The user's local date and time.

The server (Render) runs on UTC, so date.today() / datetime.now() gave the wrong
"today" for users in India: days rolled over at 05:30 IST and logged times showed
in UTC. The frontend now sends the browser's time zone in the X-Timezone header
(e.g. "Asia/Kolkata"); everything that means "today" or "now" goes through here.

Values are returned *naive* (no tzinfo) so they match the existing DB columns.
"""

from datetime import datetime, timedelta, timezone

from flask import has_request_context, request

try:
    from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
except ImportError:  # pragma: no cover
    ZoneInfo = None
    ZoneInfoNotFoundError = Exception

DEFAULT_TZ_NAME = "Asia/Kolkata"
# Fixed-offset fallback, used when the zone database isn't available
# (e.g. Windows without the tzdata package).
_IST = timezone(timedelta(hours=5, minutes=30), name="IST")


def _resolve_tz(name):
    if ZoneInfo is not None and name:
        try:
            return ZoneInfo(name)
        except (ZoneInfoNotFoundError, ValueError, KeyError):
            pass
    return None


def get_user_tz():
    """Time zone from the X-Timezone header, falling back to India time."""
    name = None
    if has_request_context():
        name = (request.headers.get("X-Timezone") or "").strip()
    return _resolve_tz(name) or _resolve_tz(DEFAULT_TZ_NAME) or _IST


def local_now():
    """Current date and time in the user's time zone (naive)."""
    return datetime.now(timezone.utc).astimezone(get_user_tz()).replace(tzinfo=None)


def local_today():
    """Today's date in the user's time zone."""
    return local_now().date()
