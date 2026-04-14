# modules/auth/routes.py

from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    jwt_required, get_jwt_identity,
    verify_jwt_in_request,
)

from modules.auth.control import (
    register_user, login_user, refresh_access_token,
    logout_user, get_profile, update_profile, change_password,
)

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json()
    result, error = register_user(data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    result, error = login_user(data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@auth_bp.route("/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    """
    Issue a new access token from a valid refresh token.
    Client sends: Authorization: Bearer <refresh_token>
    """
    user_id = int(get_jwt_identity())
    result, error = refresh_access_token(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    user_id = int(get_jwt_identity())
    result, error = logout_user(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    result, error = get_profile(user_id)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@auth_bp.route("/me", methods=["PUT"])
@jwt_required()
def update_me():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = update_profile(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200


@auth_bp.route("/change-password", methods=["POST"])
@jwt_required()
def change_pwd():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    result, error = change_password(user_id, data)
    if error:
        return jsonify(error), error["code"]
    return jsonify(result), 200