# modules/notes/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.notes.control import save_note, get_today_note, get_note_history

notes_bp = Blueprint("notes", __name__)


@notes_bp.route("/save", methods=["POST"])
@jwt_required()
def save():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = save_note(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/today", methods=["GET"])
@jwt_required()
def today():
    user_id = int(get_jwt_identity())
    result, error = get_today_note(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@notes_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    user_id = int(get_jwt_identity())
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    result, error = get_note_history(user_id, page, per_page)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200
