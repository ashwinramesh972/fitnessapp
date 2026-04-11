# modules/cardio/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.cardio.control import log_cardio, get_today_cardio, get_cardio_history

cardio_bp = Blueprint("cardio", __name__)


@cardio_bp.route("/log", methods=["POST"])
@jwt_required()
def log():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = log_cardio(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@cardio_bp.route("/today", methods=["GET"])
@jwt_required()
def today():
    user_id = int(get_jwt_identity())
    result, error = get_today_cardio(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@cardio_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    user_id = int(get_jwt_identity())
    result, error = get_cardio_history(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200
