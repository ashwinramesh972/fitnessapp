# modules/notes/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.notes.control import (
    save_mood, get_today_mood,
    add_journal_entry, update_journal_entry, delete_journal_entry,
    get_today_entries, get_journal_history,
    # Legacy
    save_note, get_today_note, get_note_history,
)

notes_bp = Blueprint("notes", __name__)


# ── Phase 2: Mood check-in ────────────────────────────────────────────────────

@notes_bp.route("/mood", methods=["POST", "PATCH"])
@jwt_required()
def mood():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = save_mood(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/mood/today", methods=["GET"])
@jwt_required()
def today_mood():
    user_id = int(get_jwt_identity())
    result, error = get_today_mood(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


# ── Phase 2: Journal entries ──────────────────────────────────────────────────

@notes_bp.route("/entry", methods=["POST"])
@jwt_required()
def add_entry():
    """
    Add a new journal entry.
    Body: { journal_type, custom_label?, title?, content, linked_workout_log_id? }
    """
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = add_journal_entry(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@notes_bp.route("/entry/<int:note_id>", methods=["PUT", "PATCH"])
@jwt_required()
def update_entry(note_id):
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = update_journal_entry(user_id, note_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/entry/<int:note_id>", methods=["DELETE"])
@jwt_required()
def delete_entry(note_id):
    user_id = int(get_jwt_identity())
    result, error = delete_journal_entry(user_id, note_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/today", methods=["GET"])
@jwt_required()
def today_entries():
    user_id = int(get_jwt_identity())
    result, error = get_today_entries(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/journal", methods=["GET"])
@jwt_required()
def journal_history():
    user_id    = int(get_jwt_identity())
    page       = request.args.get("page", 1, type=int)
    per_page   = request.args.get("per_page", 20, type=int)
    j_type     = request.args.get("type", None)
    result, error = get_journal_history(user_id, page, per_page, journal_type=j_type)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


# ── Legacy endpoints (Phase 1 compat — keep working) ─────────────────────────

@notes_bp.route("/save", methods=["POST"])
@jwt_required()
def save():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = save_note(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/today-legacy", methods=["GET"])
@jwt_required()
def today_legacy():
    user_id = int(get_jwt_identity())
    result, error = get_today_note(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    user_id  = int(get_jwt_identity())
    page     = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    result, error = get_note_history(user_id, page, per_page)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200