# modules/food/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from modules.food.control import (
    search_food, get_categories, get_recommendations,
    log_food, get_today_food, delete_food_item, get_food_history,
    add_custom_food, delete_custom_food, get_user_custom_foods,
)

food_bp = Blueprint("food", __name__)


@food_bp.route("/search", methods=["GET"])
@jwt_required()
def search():
    user_id = int(get_jwt_identity())
    q = request.args.get("q", "")
    result, error = search_food(q, user_id=user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@food_bp.route("/categories", methods=["GET"])
@jwt_required()
def categories():
    result, error = get_categories()
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@food_bp.route("/recommend", methods=["GET"])
@jwt_required()
def recommend():
    user_id = int(get_jwt_identity())
    result, error = get_recommendations(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@food_bp.route("/log", methods=["POST"])
@jwt_required()
def log():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = log_food(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@food_bp.route("/today", methods=["GET"])
@jwt_required()
def today():
    user_id = int(get_jwt_identity())
    result, error = get_today_food(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@food_bp.route("/history", methods=["GET"])
@jwt_required()
def history():
    user_id = int(get_jwt_identity())
    days = request.args.get("days", 30, type=int)
    result, error = get_food_history(user_id, days)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@food_bp.route("/item/<int:item_id>", methods=["DELETE"])
@jwt_required()
def delete_item(item_id):
    user_id = int(get_jwt_identity())
    result, error = delete_food_item(user_id, item_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


# ── Phase 2: Custom food endpoints ───────────────────────────────────────────

@food_bp.route("/custom", methods=["GET"])
@jwt_required()
def list_custom():
    """List all custom foods created by the current user."""
    user_id = int(get_jwt_identity())
    result, error = get_user_custom_foods(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@food_bp.route("/custom", methods=["POST"])
@jwt_required()
def create_custom():
    """
    Add a new custom food.
    Body: {
        name: str,
        calories_per_100g: float,
        protein_per_100g: float (optional),
        carbs_per_100g: float (optional),
        fat_per_100g: float (optional),
        serving_grams: float (optional — creates unit support)
    }
    """
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = add_custom_food(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@food_bp.route("/custom/<int:food_id>", methods=["DELETE"])
@jwt_required()
def remove_custom(food_id):
    """Delete a custom food (must be owner)."""
    user_id = int(get_jwt_identity())
    result, error = delete_custom_food(user_id, food_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200