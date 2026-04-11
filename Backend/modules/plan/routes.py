# modules/plan/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.plan.control import get_active_plan, get_all_plans, switch_plan

plan_bp = Blueprint("plan", __name__)


@plan_bp.route("/active", methods=["GET"])
@jwt_required()
def active():
    user_id = int(get_jwt_identity())
    result, error = get_active_plan(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@plan_bp.route("/all", methods=["GET"])
@jwt_required()
def all_plans():
    result, error = get_all_plans()
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@plan_bp.route("/switch", methods=["POST"])
@jwt_required()
def switch():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = switch_plan(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200
