# modules/workout/control.py

from datetime import date
from extensions import db
from helpers.time_helper import local_today, local_now
from models import WorkoutLog, SetLog, WorkoutDay, Exercise, UserPlan


def get_today_workout(user_id):
    """Return today's workout day. Works even if no plan is active."""
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()

    if not user_plan:
        # Phase 2: no plan — return empty workout with free-log option
        return {
            "has_plan":      False,
            "workout_day":   None,
            "phase":         None,
            "weeks_elapsed": None,
            "already_logged": False,
            "log_id":        None,
        }, None

    weeks_elapsed = (local_today() - user_plan.start_date).days // 7
    phase = 1 if weeks_elapsed < 2 else 2

    today_weekday = local_today().weekday()
    workout_day   = WorkoutDay.query.filter_by(
        plan_id=user_plan.plan_id,
        day_of_week=today_weekday,
    ).first()

    if not workout_day:
        return {
            "has_plan":      True,
            "workout_day":   None,
            "phase":         phase,
            "weeks_elapsed": weeks_elapsed,
            "already_logged": False,
            "log_id":        None,
        }, None

    existing_log = WorkoutLog.query.filter_by(
        user_id=user_id,
        date=local_today(),
    ).first()

    return {
        "has_plan":       True,
        "workout_day":    _workout_day_payload(workout_day, phase),
        "phase":          phase,
        "weeks_elapsed":  weeks_elapsed,
        "already_logged": existing_log is not None,
        "log_id":         existing_log.id if existing_log else None,
    }, None


def log_workout(user_id, data):
    """
    Phase 2: Log a completed workout session with per-set data.
    Body: {
        workout_day_id: int (optional — None for free workouts),
        duration_minutes: int (optional),
        notes: str (optional),
        is_free_workout: bool (optional),
        exercises: [
            {
                exercise_id: int (optional — None for free workouts),
                exercise_name: str (optional — for free workouts),
                sets: [
                    {
                        set_number: int,
                        actual_reps: int,
                        actual_weight: float,
                        is_completed: bool
                    }
                ],
                target_sets: int (optional),
                target_reps: str (optional),
                target_weight: float (optional)
            }
        ]
    }
    """
    workout_day_id  = data.get("workout_day_id")
    duration_minutes = data.get("duration_minutes")
    notes           = data.get("notes")
    is_free         = data.get("is_free_workout", False)
    exercises_data  = data.get("exercises", [])

    workout_type = "Free Workout"
    workout_day  = None

    if workout_day_id:
        workout_day = WorkoutDay.query.get(workout_day_id)
        if not workout_day:
            return None, {"error": "WorkoutDay not found", "field": "workout_day_id", "code": 404}
        workout_type = workout_day.workout_type

    # ── Create workout log ─────────────────────────────────────────────
    workout_log = WorkoutLog(
        user_id          = user_id,
        workout_day_id   = workout_day_id,
        date             = local_today(),
        workout_type     = workout_type,
        duration_minutes = duration_minutes,
        notes            = notes,
        is_free_workout  = is_free or (workout_day_id is None),
    )
    db.session.add(workout_log)
    db.session.flush()

    # ── Determine phase ────────────────────────────────────────────────
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    weeks_elapsed = (local_today() - user_plan.start_date).days // 7 if user_plan else 0
    phase = 1 if weeks_elapsed < 2 else 2

    # ── Create per-set logs ────────────────────────────────────────────
    for ex_data in exercises_data:
        exercise_id   = ex_data.get("exercise_id")
        exercise_name = ex_data.get("exercise_name")
        sets_data     = ex_data.get("sets", [])

        exercise = None
        if exercise_id:
            exercise = Exercise.query.get(exercise_id)

        # Determine targets (from exercise or from payload for free workouts)
        if exercise and phase == 1:
            target_sets   = exercise.p1_sets
            target_reps   = exercise.p1_reps
            target_weight = exercise.p1_weight_kg
        elif exercise:
            target_sets   = exercise.p2_sets
            target_reps   = exercise.p2_reps
            target_weight = exercise.p2_weight_kg
        else:
            target_sets   = ex_data.get("target_sets")
            target_reps   = ex_data.get("target_reps")
            target_weight = ex_data.get("target_weight")

        # Phase 2: one SetLog row per set
        for set_data in sets_data:
            set_log = SetLog(
                workout_log_id = workout_log.id,
                exercise_id    = exercise_id,
                exercise_name  = exercise.name if exercise else exercise_name,
                set_number     = set_data.get("set_number", 1),
                is_completed   = set_data.get("is_completed", True),
                target_sets    = target_sets,
                target_reps    = str(target_reps) if target_reps else None,
                target_weight  = target_weight,
                actual_reps    = set_data.get("actual_reps"),
                actual_weight  = set_data.get("actual_weight"),
                notes          = set_data.get("notes"),
            )
            db.session.add(set_log)

    db.session.commit()

    return {
        "message":        "Workout logged successfully",
        "workout_log_id": workout_log.id,
    }, None


def get_exercise_history(user_id, exercise_id, limit=10):
    """
    Phase 2: Get recent performance history for a specific exercise.
    Used to show "Last time: 60kg × 12, 12, 11" comparison.
    """
    set_logs = SetLog.query.filter_by(
        exercise_id=exercise_id,
    ).join(WorkoutLog).filter(
        WorkoutLog.user_id == user_id,
    ).order_by(WorkoutLog.date.desc()).limit(limit * 20).all()

    # Group by workout session
    by_session = {}
    for sl in set_logs:
        wl_id = sl.workout_log_id
        if wl_id not in by_session:
            by_session[wl_id] = {
                "date":     sl.workout_log.date.isoformat(),
                "sets":     [],
            }
        by_session[wl_id]["sets"].append({
            "set_number":    sl.set_number,
            "actual_reps":   sl.actual_reps,
            "actual_weight": sl.actual_weight,
            "is_completed":  sl.is_completed,
        })

    sessions = sorted(by_session.values(), key=lambda x: x["date"], reverse=True)[:limit]
    return sessions, None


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
        "exercises":    [_exercise_payload(ex, phase) for ex in workout_day.exercises],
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
        "exercise_name":  s.exercise_name or (s.exercise.name if s.exercise else None),
        "set_number":     s.set_number,
        "is_completed":   s.is_completed,
        "target_sets":    s.target_sets,
        "target_reps":    s.target_reps,
        "target_weight":  s.target_weight,
        "actual_reps":    s.actual_reps,
        "actual_weight":  s.actual_weight,
        "notes":          s.notes,
    }


def _log_payload(log):
    # Phase 2: group set_logs by exercise for cleaner payload
    by_exercise = {}
    for sl in sorted(log.set_logs, key=lambda s: (s.exercise_id or 0, s.set_number)):
        key  = sl.exercise_id or sl.exercise_name or "unknown"
        name = sl.exercise_name or (sl.exercise.name if sl.exercise else "Unknown")
        if key not in by_exercise:
            by_exercise[key] = {
                "exercise_id":   sl.exercise_id,
                "exercise_name": name,
                "target_sets":   sl.target_sets,
                "target_reps":   sl.target_reps,
                "target_weight": sl.target_weight,
                "sets":          [],
            }
        by_exercise[key]["sets"].append({
            "set_number":   sl.set_number,
            "actual_reps":  sl.actual_reps,
            "actual_weight": sl.actual_weight,
            "is_completed": sl.is_completed,
            "notes":        sl.notes,
        })

    return {
        "id":               log.id,
        "date":             log.date.isoformat(),
        "workout_type":     log.workout_type,
        "duration_minutes": log.duration_minutes,
        "notes":            log.notes,
        "is_free_workout":  log.is_free_workout,
        "exercises":        list(by_exercise.values()),
        # Legacy flat list for Stats tab backward compat
        "sets":             [_set_log_payload(s) for s in log.set_logs],
    }