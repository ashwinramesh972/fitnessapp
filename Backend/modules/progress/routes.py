# modules/progress/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.progress.control import log_weight, get_weight_history, get_dashboard

progress_bp = Blueprint("progress", __name__)


@progress_bp.route("/weight", methods=["POST"])
@jwt_required()
def weight():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = log_weight(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@progress_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    user_id = int(get_jwt_identity())
    result, error = get_weight_history(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@progress_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def dashboard():
    user_id = int(get_jwt_identity())
    result, error = get_dashboard(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200
