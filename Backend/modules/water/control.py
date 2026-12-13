# modules/water/control.py

from datetime import date, datetime
from extensions import db
from helpers.time_helper import local_today, local_now
from models import WaterLog

VALID_AMOUNTS = [250, 500, 750, 1000]
MAX_ML_PER_ENTRY = 5000  # one entry above 5 L is almost certainly a typo


def log_water(user_id, data):
    """
    Log a water intake entry.
    Body: { amount_ml: int }   — typically 250 / 500 / 1000
    """
    amount_ml = data.get("amount_ml")

    if not amount_ml:
        return None, {"error": "amount_ml is required", "field": "amount_ml", "code": 400}
    if not isinstance(amount_ml, int) or isinstance(amount_ml, bool) or amount_ml <= 0:
        return None, {"error": "amount_ml must be a positive integer", "field": "amount_ml", "code": 400}
    if amount_ml > MAX_ML_PER_ENTRY:
        return None, {"error": f"amount_ml can't be more than {MAX_ML_PER_ENTRY} ml in one entry", "field": "amount_ml", "code": 400}

    log = WaterLog(
        user_id   = user_id,
        date      = local_today(),
        amount_ml = amount_ml,
        logged_at = local_now().time(),
    )
    db.session.add(log)
    db.session.commit()

    return {
        "message":   "Water logged",
        "log_id":    log.id,
        "amount_ml": log.amount_ml,
        "logged_at": log.logged_at.strftime("%H:%M"),
    }, None


def get_today_water(user_id):
    logs = WaterLog.query.filter_by(user_id=user_id, date=local_today())\
                         .order_by(WaterLog.logged_at).all()
    total_ml = sum(log.amount_ml for log in logs)

    return {
        "date":     local_today().isoformat(),
        "total_ml": total_ml,
        "total_L":  round(total_ml / 1000, 2),
        "entries":  [_log_payload(log) for log in logs],
    }, None


def delete_water_log(user_id, log_id):
    """Delete a water entry (undo a wrong tap)."""
    log = db.session.get(WaterLog, log_id)
    if not log:
        return None, {"error": "Water log not found", "field": "log_id", "code": 404}
    if log.user_id != user_id:
        return None, {"error": "Not authorised", "field": "log_id", "code": 403}

    db.session.delete(log)
    db.session.commit()
    return {"message": "Water entry deleted"}, None


# ── Private helpers ───────────────────────────────────────────────────────────

def _log_payload(log):
    return {
        "id":        log.id,
        "amount_ml": log.amount_ml,
        "logged_at": log.logged_at.strftime("%H:%M") if log.logged_at else None,
    }
