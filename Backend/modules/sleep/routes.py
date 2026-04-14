# modules/sleep/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.sleep.control import (
    start_sleep, end_sleep, get_active_sleep_session,
    log_sleep, delete_sleep_log,
    get_today_sleep, get_sleep_history,
)

sleep_bp = Blueprint("sleep", __name__)


# ── Phase 2: Tap-to-start / tap-to-end ───────────────────────────────────────

@sleep_bp.route("/start", methods=["POST"])
@jwt_required()
def start():
    """Tap 'Going to sleep' — records start time now."""
    user_id = int(get_jwt_identity())
    result, error = start_sleep(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@sleep_bp.route("/end", methods=["POST"])
@jwt_required()
def end():
    """Tap 'I'm awake' — closes active session, records wake time."""
    user_id = int(get_jwt_identity())
    result, error = end_sleep(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@sleep_bp.route("/active", methods=["GET"])
@jwt_required()
def active_session():
    """Check if a sleep session is currently in progress."""
    user_id = int(get_jwt_identity())
    result, error = get_active_sleep_session(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


# ── Manual log (unchanged API — backward compat) ──────────────────────────────

@sleep_bp.route("/log", methods=["POST"])
@jwt_required()
def log():
    """Manual sleep entry (for when user forgot to use start/end)."""
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = log_sleep(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@sleep_bp.route("/<int:log_id>", methods=["DELETE"])
@jwt_required()
def delete(log_id):
    user_id = int(get_jwt_identity())
    result, error = delete_sleep_log(user_id, log_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@sleep_bp.route("/today", methods=["GET"])
@jwt_required()
def today():
    user_id = int(get_jwt_identity())
    result, error = get_today_sleep(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@sleep_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    user_id = int(get_jwt_identity())
    result, error = get_sleep_history(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200