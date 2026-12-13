# modules/auth/control.py

import re
import secrets
from datetime import date, datetime, timedelta
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, create_refresh_token

from extensions import db
from models import User, UserDetails
from helpers.tdee_helper import calculate_bmr, calculate_tdee


USERNAME_RE = re.compile(r"[A-Za-z0-9_]+")


# ── Token config ─────────────────────────────────────────────────────────────

ACCESS_TOKEN_EXPIRES  = timedelta(minutes=15)
REFRESH_TOKEN_EXPIRES = timedelta(days=30)


def register_user(data):
    """
    Create a new user account + user_details.
    Returns structured field-level errors for validation failures.
    """
    username   = data.get("username", "").strip()
    password   = data.get("password", "")
    first_name = data.get("first_name", "").strip()
    last_name  = data.get("last_name", "").strip()
    email      = data.get("email", "").strip().lower()

    # ── Validation ────────────────────────────────────────────────────
    if not username:
        return None, {"error": "Username is required", "field": "username", "code": 400}
    if len(username) < 3:
        return None, {"error": "Username must be at least 3 characters", "field": "username", "code": 400}
    if len(username) > 30:
        return None, {"error": "Username must be 30 characters or fewer", "field": "username", "code": 400}
    if not USERNAME_RE.fullmatch(username):
        return None, {"error": "Username can only contain letters, numbers and underscores", "field": "username", "code": 400}
    if not password or len(password) < 6:
        return None, {"error": "Password must be at least 6 characters", "field": "password", "code": 400}
    if len(password) > 128:
        return None, {"error": "Password is too long (max 128 characters)", "field": "password", "code": 400}
    if not first_name:
        return None, {"error": "First name is required", "field": "first_name", "code": 400}
    if not last_name:
        return None, {"error": "Last name is required", "field": "last_name", "code": 400}
    if not email or '@' not in email:
        return None, {"error": "A valid email address is required", "field": "email", "code": 400}

    if User.query.filter_by(username=username).first():
        return None, {"error": "That username is already taken", "field": "username", "code": 409}
    if UserDetails.query.filter_by(email=email).first():
        return None, {"error": "An account with that email already exists", "field": "email", "code": 409}

    # ── Create User ───────────────────────────────────────────────────
    user = User(
        username=username,
        password=generate_password_hash(password),
    )
    db.session.add(user)
    db.session.flush()

    # ── Build UserDetails ─────────────────────────────────────────────
    activity_level = data.get("activity_level", "moderate")
    height         = data.get("height")
    start_weight   = data.get("start_weight")
    age            = data.get("age")

    bmr  = None
    tdee = None
    calorie_target = None
    if height and start_weight and age:
        bmr  = calculate_bmr(start_weight, height, age)
        tdee = calculate_tdee(bmr, activity_level)
        # Default cut target: TDEE - 500 kcal
        calorie_target = round(tdee - 500, 0) if tdee else None

    dob = None
    dob_str = data.get("dob")
    if dob_str:
        try:
            dob = date.fromisoformat(dob_str)
        except ValueError:
            return None, {"error": "Date of birth must be in YYYY-MM-DD format", "field": "dob", "code": 400}

    details = UserDetails(
        user_id        = user.id,
        first_name     = first_name,
        last_name      = last_name,
        middle_name    = data.get("middle_name"),
        email          = email,
        dob            = dob,
        age            = age,
        height         = height,
        start_weight   = start_weight,
        current_weight = start_weight,
        target_weight  = data.get("target_weight"),
        activity_level = activity_level,
        bmr            = bmr,
        tdee           = tdee,
        calorie_target = calorie_target,
        water_goal_ml  = 3000,
    )
    db.session.add(details)
    db.session.commit()

    access_token  = create_access_token(identity=str(user.id), expires_delta=ACCESS_TOKEN_EXPIRES)
    refresh_token = create_refresh_token(identity=str(user.id))

    return {
        "message":       "Account created successfully",
        "access_token":  access_token,
        "refresh_token": refresh_token,
        "token":         access_token,   # backward compat
        "user":          _user_payload(user),
    }, None


def login_user(data):
    """
    Verify credentials and return JWT tokens.
    Returns specific field-level errors for better UX.
    """
    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username:
        return None, {"error": "Please enter your username", "field": "username", "code": 400}
    if not password:
        return None, {"error": "Please enter your password", "field": "password", "code": 400}

    user = User.query.filter_by(username=username).first()
    if not user:
        return None, {
            "error": "No account found with that username",
            "field": "username",
            "code": 401,
        }
    if not check_password_hash(user.password, password):
        return None, {
            "error": "Incorrect password",
            "field": "password",
            "code": 401,
        }

    access_token  = create_access_token(identity=str(user.id), expires_delta=ACCESS_TOKEN_EXPIRES)
    refresh_token = create_refresh_token(identity=str(user.id))

    return {
        "message":       "Login successful",
        "access_token":  access_token,
        "refresh_token": refresh_token,
        "token":         access_token,   # backward compat
        "user":          _user_payload(user),
    }, None


def refresh_access_token(user_id):
    """Issue a new access token from a valid refresh token."""
    user = User.query.get(user_id)
    if not user:
        return None, {"error": "User not found", "field": "user_id", "code": 404}

    access_token = create_access_token(identity=str(user.id), expires_delta=ACCESS_TOKEN_EXPIRES)

    return {
        "access_token": access_token,
        "token":        access_token,  # backward compat
    }, None


def logout_user(user_id):
    """Invalidate refresh token (client should also delete both tokens)."""
    user = User.query.get(user_id)
    if user:
        user.refresh_token         = None
        user.refresh_token_expires = None
        db.session.commit()
    return {"message": "Logged out successfully"}, None


def get_profile(user_id):
    user = User.query.get(user_id)
    if not user:
        return None, {"error": "User not found", "field": "user_id", "code": 404}
    return _user_payload(user), None


def update_profile(user_id, data):
    """Update UserDetails. Recalculates BMR/TDEE on weight/height/age/activity changes."""
    user = User.query.get(user_id)
    if not user:
        return None, {"error": "User not found", "field": "user_id", "code": 404}

    d = user.details
    if not d:
        return None, {"error": "User profile not found", "field": "details", "code": 404}

    updatable = [
        "first_name", "last_name", "middle_name",
        "height", "target_weight", "activity_level", "age",
    ]
    for field in updatable:
        if field in data:
            setattr(d, field, data[field])

    # Phase 2: water goal and calorie target
    if "water_goal_ml" in data:
        wg = int(data["water_goal_ml"])
        if wg < 500 or wg > 10000:
            return None, {"error": "Water goal must be between 500ml and 10000ml", "field": "water_goal_ml", "code": 400}
        d.water_goal_ml = wg

    if "calorie_target" in data:
        d.calorie_target = float(data["calorie_target"]) if data["calorie_target"] else None

    if "email" in data:
        new_email = data["email"].strip().lower()
        existing  = UserDetails.query.filter_by(email=new_email).first()
        if existing and existing.user_id != user_id:
            return None, {"error": "That email address is already in use", "field": "email", "code": 409}
        d.email = new_email

    if "current_weight" in data:
        d.current_weight = data["current_weight"]

    if d.height and d.current_weight and d.age:
        d.bmr  = calculate_bmr(d.current_weight, d.height, d.age)
        d.tdee = calculate_tdee(d.bmr, d.activity_level)
        # Recalculate default calorie target if user hasn't customised it
        if not data.get("calorie_target") and d.tdee:
            d.calorie_target = round(d.tdee - 500, 0)

    db.session.commit()
    return _user_payload(user), None


def change_password(user_id, data):
    """Change password — requires current password confirmation."""
    current_password = data.get("current_password", "")
    new_password     = data.get("new_password", "")

    if not current_password:
        return None, {"error": "Current password is required", "field": "current_password", "code": 400}
    if not new_password or len(new_password) < 6:
        return None, {"error": "New password must be at least 6 characters", "field": "new_password", "code": 400}

    user = User.query.get(user_id)
    if not user:
        return None, {"error": "User not found", "field": "user_id", "code": 404}

    if not check_password_hash(user.password, current_password):
        return None, {"error": "Current password is incorrect", "field": "current_password", "code": 401}

    user.password = generate_password_hash(new_password)
    db.session.commit()
    return {"message": "Password changed successfully"}, None


# ── Private helper ────────────────────────────────────────────────────────────

def _user_payload(user):
    d = user.details
    return {
        "id":       user.id,
        "username": user.username,
        "details": {
            "first_name":     d.first_name     if d else None,
            "last_name":      d.last_name      if d else None,
            "email":          d.email          if d else None,
            "age":            d.age            if d else None,
            "height":         d.height         if d else None,
            "start_weight":   d.start_weight   if d else None,
            "current_weight": d.current_weight if d else None,
            "target_weight":  d.target_weight  if d else None,
            "activity_level": d.activity_level if d else None,
            "bmr":            d.bmr            if d else None,
            "tdee":           d.tdee           if d else None,
            "calorie_target": d.calorie_target if d else None,
            "water_goal_ml":  d.water_goal_ml  if d else 3000,
        } if d else None,
    }