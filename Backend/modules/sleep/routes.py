# modules/sleep/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.sleep.control import log_sleep, get_today_sleep, get_sleep_history

sleep_bp = Blueprint("sleep", __name__)


@sleep_bp.route("/log", methods=["POST"])
@jwt_required()
def log():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = log_sleep(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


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
