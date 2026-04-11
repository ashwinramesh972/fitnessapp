# modules/sleep/control.py

from datetime import date
from extensions import db
from models import SleepLog
from helpers.sleep_helper import calculate_sleep_hours

VALID_SLEEP_TYPES = ["main", "nap"]


def log_sleep(user_id, data):
    """
    Log a sleep entry.
    Body: {
        sleep_type: "main" | "nap",
        from_time: "22:00",
        to_time:   "06:00",
        date: "YYYY-MM-DD" (optional — defaults to today),
        notes: str (optional)
    }
    """
    sleep_type = data.get("sleep_type", "main").strip().lower()
    from_time  = data.get("from_time", "").strip()
    to_time    = data.get("to_time", "").strip()
    notes      = data.get("notes")

    if sleep_type not in VALID_SLEEP_TYPES:
        return None, {"error": "sleep_type must be 'main' or 'nap'", "field": "sleep_type", "code": 400}
    if not from_time:
        return None, {"error": "from_time is required (HH:MM)", "field": "from_time", "code": 400}
    if not to_time:
        return None, {"error": "to_time is required (HH:MM)", "field": "to_time", "code": 400}

    # Parse date
    sleep_date = date.today()
    if "date" in data:
        try:
            sleep_date = date.fromisoformat(data["date"])
        except ValueError:
            return None, {"error": "date must be YYYY-MM-DD", "field": "date", "code": 400}

    # Validate time format
    try:
        from datetime import datetime
        datetime.strptime(from_time, "%H:%M")
        datetime.strptime(to_time, "%H:%M")
    except ValueError:
        return None, {"error": "Times must be in HH:MM format", "field": "from_time", "code": 400}

    duration_hours = calculate_sleep_hours(from_time, to_time)

    log = SleepLog(
        user_id        = user_id,
        date           = sleep_date,
        sleep_type     = sleep_type,
        from_time      = from_time,
        to_time        = to_time,
        duration_hours = duration_hours,
        notes          = notes,
    )
    db.session.add(log)
    db.session.commit()

    return {
        "message":        "Sleep logged",
        "log_id":         log.id,
        "sleep_type":     sleep_type,
        "from_time":      from_time,
        "to_time":        to_time,
        "duration_hours": duration_hours,
    }, None


def get_today_sleep(user_id):
    logs = SleepLog.query.filter_by(user_id=user_id, date=date.today()).all()
    total_hours = round(sum(log.duration_hours or 0 for log in logs), 1)

    return {
        "date":        date.today().isoformat(),
        "total_hours": total_hours,
        "entries":     [_log_payload(log) for log in logs],
    }, None


def get_sleep_history(user_id):
    logs = SleepLog.query.filter_by(user_id=user_id)\
                         .order_by(SleepLog.date.desc()).all()
    return [_log_payload(log) for log in logs], None


# ── Private helpers ───────────────────────────────────────────────────────────

def _log_payload(log):
    return {
        "id":             log.id,
        "date":           log.date.isoformat(),
        "sleep_type":     log.sleep_type,
        "from_time":      log.from_time,
        "to_time":        log.to_time,
        "duration_hours": log.duration_hours,
        "notes":          log.notes,
    }
