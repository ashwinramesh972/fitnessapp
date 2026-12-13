# modules/water/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.water.control import log_water, get_today_water, delete_water_log

water_bp = Blueprint("water", __name__)


@water_bp.route("/log", methods=["POST"])
@jwt_required()
def log():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = log_water(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@water_bp.route("/today", methods=["GET"])
@jwt_required()
def today():
    user_id = int(get_jwt_identity())
    result, error = get_today_water(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@water_bp.route("/<int:log_id>", methods=["DELETE"])
@jwt_required()
def delete(log_id):
    user_id = int(get_jwt_identity())
    result, error = delete_water_log(user_id, log_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200
