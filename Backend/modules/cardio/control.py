# modules/cardio/control.py

from datetime import date
from extensions import db
from helpers.time_helper import local_today, local_now
from models import CardioLog, User
from helpers.cardio_helper import calculate_calories_burned

VALID_ACTIVITIES = ["walk", "jog", "run", "cricket", "cycling", "other"]
MAX_DURATION_MINUTES = 600


def log_cardio(user_id, data):
    """
    Log a cardio session.
    Body: {
        activity_type: str,       walk | jog | run | cricket | cycling | other
        duration_minutes: int,
        distance_km: float (optional),
        notes: str (optional)
    }
    """
    activity_type    = data.get("activity_type", "").strip().lower()
    duration_minutes = data.get("duration_minutes")
    distance_km      = data.get("distance_km")
    notes            = data.get("notes")

    if not activity_type:
        return None, {"error": "activity_type is required", "field": "activity_type", "code": 400}
    if activity_type not in VALID_ACTIVITIES:
        return None, {
            "error": f"activity_type must be one of: {', '.join(VALID_ACTIVITIES)}",
            "field": "activity_type", "code": 400,
        }
    if (not isinstance(duration_minutes, int) or isinstance(duration_minutes, bool)
            or duration_minutes <= 0):
        return None, {"error": "duration_minutes must be a positive integer", "field": "duration_minutes", "code": 400}
    if duration_minutes > MAX_DURATION_MINUTES:
        return None, {"error": f"duration_minutes can't be more than {MAX_DURATION_MINUTES} (10 hours)", "field": "duration_minutes", "code": 400}

    # Get user's current weight for MET calculation
    user = User.query.get(user_id)
    weight_kg = 85.0  # safe fallback
    if user and user.details and user.details.current_weight:
        weight_kg = user.details.current_weight

    calories_burned = calculate_calories_burned(activity_type, duration_minutes, weight_kg)

    log = CardioLog(
        user_id          = user_id,
        date             = local_today(),
        activity_type    = activity_type,
        duration_minutes = duration_minutes,
        distance_km      = distance_km,
        calories_burned  = calories_burned,
        notes            = notes,
    )
    db.session.add(log)
    db.session.commit()

    return {
        "message":        "Cardio logged",
        "log_id":         log.id,
        "activity_type":  activity_type,
        "duration_minutes": duration_minutes,
        "calories_burned": calories_burned,
    }, None


def get_today_cardio(user_id):
    logs = CardioLog.query.filter_by(user_id=user_id, date=local_today()).all()
    total_calories = round(sum(log.calories_burned or 0 for log in logs), 1)
    total_minutes  = sum(log.duration_minutes for log in logs)

    return {
        "date":            local_today().isoformat(),
        "total_calories_burned": total_calories,
        "total_minutes":   total_minutes,
        "entries":         [_log_payload(log) for log in logs],
    }, None


def get_cardio_history(user_id):
    logs = CardioLog.query.filter_by(user_id=user_id)\
                          .order_by(CardioLog.date.desc()).all()
    return [_log_payload(log) for log in logs], None


# ── Private helpers ───────────────────────────────────────────────────────────

def _log_payload(log):
    return {
        "id":               log.id,
        "date":             log.date.isoformat(),
        "activity_type":    log.activity_type,
        "duration_minutes": log.duration_minutes,
        "distance_km":      log.distance_km,
        "calories_burned":  log.calories_burned,
        "notes":            log.notes,
    }
