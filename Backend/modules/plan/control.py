# modules/plan/control.py

from datetime import date
from extensions import db
from helpers.time_helper import local_today, local_now
from models import Plan, UserPlan, WorkoutDay, Exercise


def get_active_plan(user_id):
    """Return the user's active plan + today's workout day with phase-aware targets"""
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    if not user_plan:
        return None, {"error": "No active plan found", "field": "plan", "code": 404}

    plan = user_plan.plan

    # Determine phase
    weeks_elapsed = (local_today() - user_plan.start_date).days // 7
    phase = 1 if weeks_elapsed < 2 else 2

    # Today's workout day
    today_weekday = local_today().weekday()   # 0=Monday
    workout_day = WorkoutDay.query.filter_by(
        plan_id=plan.id,
        day_of_week=today_weekday,
    ).first()

    return {
        "plan": _plan_payload(plan),
        "user_plan": {
            "id":            user_plan.id,
            "start_date":    user_plan.start_date.isoformat(),
            "weeks_elapsed": weeks_elapsed,
            "phase":         phase,
        },
        "today": _workout_day_payload(workout_day, phase) if workout_day else None,
    }, None


def get_all_plans():
    plans = Plan.query.all()
    return [_plan_payload(p) for p in plans], None


def switch_plan(user_id, data):
    plan_id = data.get("plan_id")
    if not plan_id:
        return None, {"error": "plan_id is required", "field": "plan_id", "code": 400}

    plan = Plan.query.get(plan_id)
    if not plan:
        return None, {"error": "Plan not found", "field": "plan_id", "code": 404}

    # Deactivate current plan
    current = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    if current:
        if current.plan_id == plan_id:
            return None, {"error": "This plan is already active", "field": "plan_id", "code": 409}
        current.is_active = False

    # Activate new plan
    new_plan = UserPlan(
        user_id    = user_id,
        plan_id    = plan_id,
        start_date = local_today(),
        is_active  = True,
    )
    db.session.add(new_plan)
    db.session.commit()

    return {"message": f"Switched to plan: {plan.name}", "plan_id": plan_id}, None


# ── Private helpers ───────────────────────────────────────────────────────────

def _plan_payload(plan):
    return {
        "id":             plan.id,
        "name":           plan.name,
        "description":    plan.description,
        "duration_weeks": plan.duration_weeks,
        "goal":           plan.goal,
    }


def _exercise_payload(ex, phase):
    if phase == 1:
        return {
            "id":           ex.id,
            "name":         ex.name,
            "order_index":  ex.order_index,
            "sets":         ex.p1_sets,
            "reps":         ex.p1_reps,
            "weight_kg":    ex.p1_weight_kg,
            "rest_seconds": ex.p1_rest_seconds,
            "notes":        ex.notes,
            "phase":        1,
        }
    return {
        "id":           ex.id,
        "name":         ex.name,
        "order_index":  ex.order_index,
        "sets":         ex.p2_sets,
        "reps":         ex.p2_reps,
        "weight_kg":    ex.p2_weight_kg,
        "rest_seconds": ex.p2_rest_seconds,
        "notes":        ex.notes,
        "phase":        2,
    }


def _workout_day_payload(workout_day, phase=1):
    return {
        "id":           workout_day.id,
        "day_of_week":  workout_day.day_of_week,
        "workout_type": workout_day.workout_type,
        "focus":        workout_day.focus,
        "is_rest_day":  workout_day.is_rest_day,
        "exercises": [
            _exercise_payload(ex, phase)
            for ex in workout_day.exercises
        ],
    }
