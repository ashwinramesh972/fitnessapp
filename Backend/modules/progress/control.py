# modules/progress/control.py

from datetime import date
from extensions import db
from helpers.time_helper import local_today, local_now
from models import (
    WeightLog, FoodLog, CardioLog, WaterLog,
    SleepLog, User, UserPlan,
)
from helpers.tdee_helper import calculate_bmr, calculate_tdee


def log_weight(user_id, data):
    """
    Log Monday weigh-in.
    Body: { weight: float, notes: str (optional) }
    Automatically recalculates BMR/TDEE and updates current_weight.
    """
    weight = data.get("weight")
    notes  = data.get("notes")

    if not weight or weight <= 0:
        return None, {"error": "weight must be a positive number", "field": "weight", "code": 400}

    # Determine week number from active plan
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    if user_plan:
        week_number = (local_today() - user_plan.start_date).days // 7 + 1
    else:
        # No plan — count existing logs
        week_number = WeightLog.query.filter_by(user_id=user_id).count() + 1

    # Prevent duplicate for same date
    existing = WeightLog.query.filter_by(user_id=user_id, date=local_today()).first()
    if existing:
        return None, {"error": "Weight already logged today", "field": "date", "code": 409}

    log = WeightLog(
        user_id     = user_id,
        week_number = week_number,
        date        = local_today(),
        weight      = weight,
        notes       = notes,
    )
    db.session.add(log)

    # Update UserDetails — current_weight + recalculate TDEE
    user = User.query.get(user_id)
    if user and user.details:
        d = user.details
        d.current_weight = weight
        if d.height and d.age:
            d.bmr  = calculate_bmr(weight, d.height, d.age)
            d.tdee = calculate_tdee(d.bmr, d.activity_level)

    db.session.commit()

    return {
        "message":     "Weight logged",
        "log_id":      log.id,
        "week_number": week_number,
        "weight":      weight,
        "new_tdee":    user.details.tdee if user and user.details else None,
    }, None


def get_weight_history(user_id):
    logs = WeightLog.query.filter_by(user_id=user_id)\
                          .order_by(WeightLog.week_number).all()

    user = User.query.get(user_id)
    start_weight  = user.details.start_weight  if user and user.details else None
    target_weight = user.details.target_weight if user and user.details else None

    return {
        "start_weight":  start_weight,
        "target_weight": target_weight,
        "logs": [_weight_log_payload(log) for log in logs],
        "chart_data": [
            {"week": log.week_number, "weight": log.weight}
            for log in logs
        ],
    }, None


def get_dashboard(user_id):
    """
    Full daily summary — the calorie equation + all modules.
    TDEE - calories_in + calories_burned = net_balance
    """
    today = local_today()
    user  = User.query.get(user_id)

    if not user or not user.details:
        return None, {"error": "User profile not found", "field": "user_id", "code": 404}

    d = user.details

    # ── Calorie equation ──────────────────────────────────────────────
    tdee = d.tdee or 0

    food_logs      = FoodLog.query.filter_by(user_id=user_id, date=today).all()
    calories_in    = round(sum(log.total_calories() for log in food_logs), 1)
    protein_in     = round(sum(log.total_protein()  for log in food_logs), 1)
    carbs_in       = round(sum(log.total_carbs()    for log in food_logs), 1)
    fat_in         = round(sum(log.total_fat()      for log in food_logs), 1)

    cardio_logs    = CardioLog.query.filter_by(user_id=user_id, date=today).all()
    calories_burned = round(sum(c.calories_burned or 0 for c in cardio_logs), 1)

    net_balance    = round(tdee - calories_in + calories_burned, 1)
    on_track       = net_balance > 0   # positive = under maintenance = good for cut

    # ── Water ─────────────────────────────────────────────────────────
    water_logs = WaterLog.query.filter_by(user_id=user_id, date=today).all()
    total_water_ml = sum(w.amount_ml for w in water_logs)

    # ── Sleep ─────────────────────────────────────────────────────────
    sleep_logs  = SleepLog.query.filter_by(user_id=user_id, date=today).all()
    total_sleep = round(sum(s.duration_hours or 0 for s in sleep_logs), 1)

    # ── Plan info ─────────────────────────────────────────────────────
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    week_number   = None
    phase         = None
    plan_name     = None
    if user_plan:
        weeks_elapsed = (today - user_plan.start_date).days // 7
        week_number   = weeks_elapsed + 1
        phase         = 1 if weeks_elapsed < 2 else 2
        plan_name     = user_plan.plan.name

    # ── Latest weight log ─────────────────────────────────────────────
    latest_weight_log = WeightLog.query.filter_by(user_id=user_id)\
                                       .order_by(WeightLog.date.desc()).first()

    return {
        "date":  today.isoformat(),
        "user": {
            "name":           f"{d.first_name} {d.last_name}",
            "current_weight": d.current_weight,
            "target_weight":  d.target_weight,
        },
        "plan": {
            "name":        plan_name,
            "week_number": week_number,
            "phase":       phase,
        },
        "calorie_equation": {
            "tdee":            round(tdee, 1),
            "calories_in":     calories_in,
            "calories_burned": calories_burned,
            "net_balance":     net_balance,
            "on_track":        on_track,
            "status":          "on_track 🔥" if on_track else "over_target ⚠️",
        },
        "macros": {
            "protein_g": protein_in,
            "carbs_g":   carbs_in,
            "fat_g":     fat_in,
        },
        "water": {
            "total_ml": total_water_ml,
            "total_L":  round(total_water_ml / 1000, 2),
        },
        "sleep": {
            "total_hours": total_sleep,
        },
        "weight": {
            "last_logged":  latest_weight_log.weight      if latest_weight_log else None,
            "last_log_date": latest_weight_log.date.isoformat() if latest_weight_log else None,
        },
    }, None


# ── Private helpers ───────────────────────────────────────────────────────────

def _weight_log_payload(log):
    return {
        "id":          log.id,
        "week_number": log.week_number,
        "date":        log.date.isoformat(),
        "weight":      log.weight,
        "notes":       log.notes,
    }
