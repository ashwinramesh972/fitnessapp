# modules/workout/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.workout.control import (
    get_today_workout, log_workout,
    get_workout_history, get_workout_by_date,
    get_exercise_history,
)

workout_bp = Blueprint("workout", __name__)


@workout_bp.route("/today", methods=["GET"])
@jwt_required()
def today():
    user_id = int(get_jwt_identity())
    result, error = get_today_workout(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@workout_bp.route("/log", methods=["POST"])
@jwt_required()
def log():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = log_workout(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@workout_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    user_id = int(get_jwt_identity())
    result, error = get_workout_history(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@workout_bp.route("/<string:date_str>", methods=["GET"])
@jwt_required()
def by_date(date_str):
    user_id = int(get_jwt_identity())
    result, error = get_workout_by_date(user_id, date_str)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


# ── Phase 2: Exercise history ─────────────────────────────────────────────────

@workout_bp.route("/exercise/<int:exercise_id>/history", methods=["GET"])
@jwt_required()
def exercise_history(exercise_id):
    """
    Get recent performance history for one exercise.
    Used to show "Last time you did this: 60kg × 12, 12, 11, 10"
    Query param: ?limit=5 (default 5)
    """
    user_id = int(get_jwt_identity())
    limit   = request.args.get("limit", 5, type=int)
    result, error = get_exercise_history(user_id, exercise_id, limit=limit)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200