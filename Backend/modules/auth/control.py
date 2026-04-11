
from datetime import date
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token

from extensions import db
from models import User, UserDetails
from helpers.tdee_helper import calculate_bmr, calculate_tdee


def register_user(data):
    """
    Create a new user account + user_details.
    Required fields: username, password, first_name, last_name, email
    Optional: middle_name, dob, age, height, start_weight, target_weight, activity_level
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
    if not password or len(password) < 6:
        return None, {"error": "Password must be at least 6 characters", "field": "password", "code": 400}
    if not first_name:
        return None, {"error": "First name is required", "field": "first_name", "code": 400}
    if not last_name:
        return None, {"error": "Last name is required", "field": "last_name", "code": 400}
    if not email:
        return None, {"error": "Email is required", "field": "email", "code": 400}

    if User.query.filter_by(username=username).first():
        return None, {"error": "Username already taken", "field": "username", "code": 409}
    if UserDetails.query.filter_by(email=email).first():
        return None, {"error": "Email already registered", "field": "email", "code": 409}

    # ── Create User ───────────────────────────────────────────────────
    user = User(
        username=username,
        password=generate_password_hash(password),
    )
    db.session.add(user)
    db.session.flush()  # get user.id

    # ── Build UserDetails ─────────────────────────────────────────────
    activity_level = data.get("activity_level", "moderate")
    height         = data.get("height")         # cm
    start_weight   = data.get("start_weight")   # kg
    age            = data.get("age")

    # Calculate BMR/TDEE if enough info is provided
    bmr  = None
    tdee = None
    if height and start_weight and age:
        bmr  = calculate_bmr(start_weight, height, age)
        tdee = calculate_tdee(bmr, activity_level)

    # Parse dob string → date object
    dob = None
    dob_str = data.get("dob")
    if dob_str:
        try:
            dob = date.fromisoformat(dob_str)   # "YYYY-MM-DD"
        except ValueError:
            return None, {"error": "dob must be in YYYY-MM-DD format", "field": "dob", "code": 400}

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
    )
    db.session.add(details)
    db.session.commit()

    token = create_access_token(identity=str(user.id))

    return {
        "message": "Account created successfully",
        "token": token,
        "user": _user_payload(user),
    }, None


def login_user(data):
    """Verify credentials and return JWT token"""
    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username:
        return None, {"error": "Username is required", "field": "username", "code": 400}
    if not password:
        return None, {"error": "Password is required", "field": "password", "code": 400}

    user = User.query.filter_by(username=username).first()
    if not user or not check_password_hash(user.password, password):
        return None, {"error": "Invalid username or password", "field": "credentials", "code": 401}

    token = create_access_token(identity=str(user.id))

    return {
        "message": "Login successful",
        "token": token,
        "user": _user_payload(user),
    }, None


def get_profile(user_id):
    user = User.query.get(user_id)
    if not user:
        return None, {"error": "User not found", "field": "user_id", "code": 404}
    return _user_payload(user), None


def update_profile(user_id, data):
    """
    Update UserDetails fields.
    If weight/height/age/activity_level changes → recalculate BMR/TDEE.
    """
    user = User.query.get(user_id)
    if not user:
        return None, {"error": "User not found", "field": "user_id", "code": 404}

    d = user.details
    if not d:
        return None, {"error": "User profile not found", "field": "details", "code": 404}

    # Update allowed fields
    updatable = [
        "first_name", "last_name", "middle_name",
        "height", "target_weight", "activity_level", "age",
    ]
    for field in updatable:
        if field in data:
            setattr(d, field, data[field])

    # Email change — check uniqueness
    if "email" in data:
        new_email = data["email"].strip().lower()
        existing = UserDetails.query.filter_by(email=new_email).first()
        if existing and existing.user_id != user_id:
            return None, {"error": "Email already in use", "field": "email", "code": 409}
        d.email = new_email

    # Weight update → also update current_weight and recalculate TDEE
    if "current_weight" in data:
        d.current_weight = data["current_weight"]

    # Recalculate BMR/TDEE whenever relevant fields change
    if d.height and d.current_weight and d.age:
        d.bmr  = calculate_bmr(d.current_weight, d.height, d.age)
        d.tdee = calculate_tdee(d.bmr, d.activity_level)

    db.session.commit()
    return _user_payload(user), None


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
        } if d else None,
    }