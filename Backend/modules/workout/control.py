# modules/workout/control.py

from datetime import date
from extensions import db
from models import WorkoutLog, SetLog, WorkoutDay, Exercise, UserPlan


def get_today_workout(user_id):
    """Return today's workout day with phase-aware targets"""
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    if not user_plan:
        return None, {"error": "No active plan found", "field": "plan", "code": 404}

    weeks_elapsed = (date.today() - user_plan.start_date).days // 7
    phase = 1 if weeks_elapsed < 2 else 2

    today_weekday = date.today().weekday()
    workout_day = WorkoutDay.query.filter_by(
        plan_id=user_plan.plan_id,
        day_of_week=today_weekday,
    ).first()

    if not workout_day:
        return None, {"error": "No workout found for today", "field": "day", "code": 404}

    # Check if user already logged today
    existing_log = WorkoutLog.query.filter_by(
        user_id=user_id,
        date=date.today(),
    ).first()

    return {
        "workout_day":  _workout_day_payload(workout_day, phase),
        "phase":        phase,
        "weeks_elapsed": weeks_elapsed,
        "already_logged": existing_log is not None,
        "log_id":       existing_log.id if existing_log else None,
    }, None


def log_workout(user_id, data):
    """
    Log a completed workout session.
    Body: {
        workout_day_id: int,
        duration_minutes: int (optional),
        notes: str (optional),
        sets: [
            {
                exercise_id: int,
                actual_sets: int,
                actual_reps: str,   e.g. "12" or "10,12,11"
                actual_weight: float,
                notes: str (optional)
            }
        ]
    }
    """
    workout_day_id   = data.get("workout_day_id")
    duration_minutes = data.get("duration_minutes")
    notes            = data.get("notes")
    sets_data        = data.get("sets", [])

    if not workout_day_id:
        return None, {"error": "workout_day_id is required", "field": "workout_day_id", "code": 400}

    workout_day = WorkoutDay.query.get(workout_day_id)
    if not workout_day:
        return None, {"error": "WorkoutDay not found", "field": "workout_day_id", "code": 404}

    # ── Create workout log ────────────────────────────────────────────
    workout_log = WorkoutLog(
        user_id          = user_id,
        workout_day_id   = workout_day_id,
        date             = date.today(),
        workout_type     = workout_day.workout_type,
        duration_minutes = duration_minutes,
        notes            = notes,
    )
    db.session.add(workout_log)
    db.session.flush()

    # ── Determine phase for target snapshot ──────────────────────────
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    weeks_elapsed = (date.today() - user_plan.start_date).days // 7 if user_plan else 0
    phase = 1 if weeks_elapsed < 2 else 2

    # ── Create set logs ───────────────────────────────────────────────
    for s in sets_data:
        exercise_id = s.get("exercise_id")
        if not exercise_id:
            continue

        exercise = Exercise.query.get(exercise_id)
        if not exercise:
            continue

        # Snapshot the target from the right phase
        if phase == 1:
            target_sets   = exercise.p1_sets
            target_reps   = exercise.p1_reps
            target_weight = exercise.p1_weight_kg
        else:
            target_sets   = exercise.p2_sets
            target_reps   = exercise.p2_reps
            target_weight = exercise.p2_weight_kg

        set_log = SetLog(
            workout_log_id = workout_log.id,
            exercise_id    = exercise_id,
            target_sets    = target_sets,
            target_reps    = target_reps,
            target_weight  = target_weight,
            actual_sets    = s.get("actual_sets"),
            actual_reps    = s.get("actual_reps"),
            actual_weight  = s.get("actual_weight"),
            notes          = s.get("notes"),
        )
        db.session.add(set_log)

    db.session.commit()

    return {
        "message":       "Workout logged successfully",
        "workout_log_id": workout_log.id,
    }, None


def get_workout_history(user_id):
    logs = WorkoutLog.query.filter_by(user_id=user_id)\
                           .order_by(WorkoutLog.date.desc()).all()
    return [_log_payload(log) for log in logs], None


def get_workout_by_date(user_id, date_str):
    try:
        target_date = date.fromisoformat(date_str)
    except ValueError:
        return None, {"error": "Date must be YYYY-MM-DD", "field": "date", "code": 400}

    log = WorkoutLog.query.filter_by(user_id=user_id, date=target_date).first()
    if not log:
        return None, {"error": "No workout log for this date", "field": "date", "code": 404}

    return _log_payload(log), None


# ── Private helpers ───────────────────────────────────────────────────────────

def _workout_day_payload(workout_day, phase=1):
    return {
        "id":           workout_day.id,
        "day_of_week":  workout_day.day_of_week,
        "workout_type": workout_day.workout_type,
        "focus":        workout_day.focus,
        "is_rest_day":  workout_day.is_rest_day,
        "exercises": [_exercise_payload(ex, phase) for ex in workout_day.exercises],
    }


def _exercise_payload(ex, phase):
    sets   = ex.p1_sets        if phase == 1 else ex.p2_sets
    reps   = ex.p1_reps        if phase == 1 else ex.p2_reps
    weight = ex.p1_weight_kg   if phase == 1 else ex.p2_weight_kg
    rest   = ex.p1_rest_seconds if phase == 1 else ex.p2_rest_seconds
    return {
        "id":           ex.id,
        "name":         ex.name,
        "order_index":  ex.order_index,
        "sets":         sets,
        "reps":         reps,
        "weight_kg":    weight,
        "rest_seconds": rest,
        "notes":        ex.notes,
        "phase":        phase,
    }


def _set_log_payload(s):
    return {
        "id":             s.id,
        "exercise_id":    s.exercise_id,
        "exercise_name":  s.exercise.name if s.exercise else None,
        "target_sets":    s.target_sets,
        "target_reps":    s.target_reps,
        "target_weight":  s.target_weight,
        "actual_sets":    s.actual_sets,
        "actual_reps":    s.actual_reps,
        "actual_weight":  s.actual_weight,
        "notes":          s.notes,
    }


def _log_payload(log):
    return {
        "id":               log.id,
        "date":             log.date.isoformat(),
        "workout_type":     log.workout_type,
        "duration_minutes": log.duration_minutes,
        "notes":            log.notes,
        "sets":             [_set_log_payload(s) for s in log.set_logs],
    }
