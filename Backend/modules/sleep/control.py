# modules/sleep/control.py

from datetime import date, datetime, timedelta
from extensions import db
from helpers.time_helper import local_today, local_now
from models import SleepLog
from helpers.sleep_helper import calculate_sleep_hours

VALID_SLEEP_TYPES = ["main", "nap"]


def start_sleep(user_id):
    """
    Phase 2: Tap-to-start sleep tracking.
    Records sleep_started_at = now().
    Returns the active session so frontend can show "sleep in progress".
    """
    # Check for existing active session
    active = SleepLog.query.filter_by(
        user_id=user_id,
        is_active_session=True,
    ).first()
    if active:
        return None, {
            "error": "A sleep session is already in progress. Wake up first.",
            "field": "session",
            "code": 409,
        }

    now       = local_now()
    from_time = now.strftime("%H:%M")

    # Wake-up date will be determined when session ends.
    # For now set date = today.
    log = SleepLog(
        user_id           = user_id,
        date              = local_today(),
        sleep_type        = "main",
        from_time         = from_time,
        to_time           = "",          # filled on wake-up
        sleep_started_at  = now,
        is_active_session = True,
    )
    db.session.add(log)
    db.session.commit()

    return {
        "message":     "Sleep started — good night! 🌙",
        "log_id":      log.id,
        "sleep_type":  "main",
        "started_at":  now.isoformat(),
        "from_time":   from_time,
    }, None


def end_sleep(user_id):
    """
    Phase 2: Tap-to-end sleep tracking.
    Finds the active session, calculates duration.
    Wake-up date = today (authoritative date for the sleep entry).
    """
    active = SleepLog.query.filter_by(
        user_id=user_id,
        is_active_session=True,
    ).first()
    if not active:
        return None, {
            "error": "No active sleep session found. Start one first.",
            "field": "session",
            "code": 404,
        }

    now     = local_now()
    to_time = now.strftime("%H:%M")

    # Wake-up date = today (authoritative)
    active.date             = local_today()
    active.to_time          = to_time
    active.sleep_ended_at   = now
    active.is_active_session = False
    active.duration_hours   = calculate_sleep_hours(active.from_time, to_time)

    db.session.commit()

    return {
        "message":        "Wake up logged — good morning! ☀️",
        "log_id":         active.id,
        "from_time":      active.from_time,
        "to_time":        to_time,
        "duration_hours": active.duration_hours,
    }, None


def get_active_sleep_session(user_id):
    """Check if there's an in-progress sleep session (for UI state)."""
    active = SleepLog.query.filter_by(
        user_id=user_id,
        is_active_session=True,
    ).first()
    if not active:
        return {"active": False, "session": None}, None

    elapsed_hours = (
        (local_now() - active.sleep_started_at).seconds / 3600
        if active.sleep_started_at else 0
    )

    return {
        "active": True,
        "session": {
            "log_id":          active.id,
            "sleep_type":      active.sleep_type,
            "from_time":       active.from_time,
            "started_at":      active.sleep_started_at.isoformat() if active.sleep_started_at else None,
            "elapsed_hours":   round(elapsed_hours, 1),
        },
    }, None


def log_sleep(user_id, data):
    """
    Manual sleep logging (for when user forgot to tap start/stop).
    Phase 2: Wake-up date is always the authoritative date.
    Body: {
        sleep_type: "main" | "nap",
        from_time: "22:00",
        to_time:   "06:30",
        date: "YYYY-MM-DD" (the WAKE-UP date — defaults to today),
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
        return None, {"error": "from_time is required (HH:MM format)", "field": "from_time", "code": 400}
    if not to_time:
        return None, {"error": "to_time is required (HH:MM format)", "field": "to_time", "code": 400}

    # Phase 2: date = wake-up date (defaults to today)
    wake_date = local_today()
    if "date" in data and data["date"]:
        try:
            wake_date = date.fromisoformat(data["date"])
        except ValueError:
            return None, {"error": "date must be YYYY-MM-DD format (your wake-up date)", "field": "date", "code": 400}
    if wake_date > local_today():
        return None, {"error": "You can't log sleep for a future date", "field": "date", "code": 400}

    try:
        datetime.strptime(from_time, "%H:%M")
        datetime.strptime(to_time, "%H:%M")
    except ValueError:
        return None, {"error": "Times must be in HH:MM format (e.g. 22:30)", "field": "from_time", "code": 400}

    if from_time == to_time:
        return None, {"error": "Wake-up time must be different from sleep time", "field": "to_time", "code": 400}
    # Night sleep may cross midnight (23:30 → 07:00). A nap is a daytime block,
    # so a wake time earlier than the start time is a typo, not a 23-hour nap.
    if sleep_type == "nap" and to_time < from_time:
        return None, {"error": "A nap must end after it starts (same day)", "field": "to_time", "code": 400}

    # Guard against accidentally logging same main sleep twice for same wake date
    if sleep_type == "main":
        existing_main = SleepLog.query.filter_by(
            user_id=user_id,
            date=wake_date,
            sleep_type="main",
            is_active_session=False,
        ).first()
        if existing_main:
            return None, {
                "error": "Main sleep already logged for this date. Edit it or log a nap instead.",
                "field": "date",
                "code": 409,
            }

    duration_hours = calculate_sleep_hours(from_time, to_time)

    log = SleepLog(
        user_id        = user_id,
        date           = wake_date,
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
        "date":           wake_date.isoformat(),
        "from_time":      from_time,
        "to_time":        to_time,
        "duration_hours": duration_hours,
    }, None


def delete_sleep_log(user_id, log_id):
    """Delete a sleep entry."""
    log = SleepLog.query.get(log_id)
    if not log:
        return None, {"error": "Sleep log not found", "field": "log_id", "code": 404}
    if log.user_id != user_id:
        return None, {"error": "Not authorised", "field": "log_id", "code": 403}

    db.session.delete(log)
    db.session.commit()
    return {"message": "Sleep entry deleted"}, None


def get_today_sleep(user_id):
    logs = SleepLog.query.filter_by(user_id=user_id, date=local_today()).all()
    total_hours = round(sum(log.duration_hours or 0 for log in logs), 1)

    # Also check for active session
    active = SleepLog.query.filter_by(user_id=user_id, is_active_session=True).first()
    active_session = None
    if active:
        elapsed = (
            (local_now() - active.sleep_started_at).seconds / 3600
            if active.sleep_started_at else 0
        )
        active_session = {
            "log_id":        active.id,
            "from_time":     active.from_time,
            "elapsed_hours": round(elapsed, 1),
        }

    return {
        "date":           local_today().isoformat(),
        "total_hours":    total_hours,
        "active_session": active_session,
        "entries":        [_log_payload(log) for log in logs if not log.is_active_session],
    }, None


def get_sleep_history(user_id):
    logs = SleepLog.query.filter_by(user_id=user_id, is_active_session=False)\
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
        "is_active":      log.is_active_session,
    }