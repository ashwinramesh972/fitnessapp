# modules/food/control.py

from datetime import date, datetime, timedelta
from sqlalchemy import and_
from extensions import db
from helpers.time_helper import local_today, local_now
from models import FoodItem, FoodLog, FoodLogItem, FoodRecommendation, UserPlan
from helpers.calorie_helper import calculate_nutrition, units_to_grams

MAX_GRAMS_PER_ITEM = 5000  # 5 kg of one food in one meal is almost certainly a typo


def get_food_history(user_id, days=30):
    """Return food logs for the last N days, grouped by date."""
    since = local_today() - timedelta(days=days)

    logs = FoodLog.query.filter(
        and_(FoodLog.user_id == user_id, FoodLog.date >= since)
    ).order_by(FoodLog.date.desc()).all()

    by_date = {}
    for log in logs:
        d = log.date.isoformat()
        if d not in by_date:
            by_date[d] = {
                "date":           d,
                "total_calories": 0.0,
                "total_protein":  0.0,
                "total_carbs":    0.0,
                "total_fat":      0.0,
                "meals":          [],
            }
        by_date[d]["total_calories"] += log.total_calories()
        by_date[d]["total_protein"]  += log.total_protein()
        by_date[d]["total_carbs"]    += log.total_carbs()
        by_date[d]["total_fat"]      += log.total_fat()
        by_date[d]["meals"].append(_food_log_payload(log))

    for d in by_date:
        by_date[d]["total_calories"] = round(by_date[d]["total_calories"], 1)
        by_date[d]["total_protein"]  = round(by_date[d]["total_protein"],  1)
        by_date[d]["total_carbs"]    = round(by_date[d]["total_carbs"],    1)
        by_date[d]["total_fat"]      = round(by_date[d]["total_fat"],      1)

    result = sorted(by_date.values(), key=lambda x: x["date"], reverse=True)
    return {"days": days, "history": result}, None


def search_food(query, user_id=None):
    """
    Search food items by name (case-insensitive).
    Returns global foods + user's custom foods.
    """
    if not query or len(query.strip()) < 1:
        return None, {"error": "Search query is required", "field": "q", "code": 400}

    q = query.strip()

    # Global (non-custom) foods
    global_items = FoodItem.query.filter(
        FoodItem.name.ilike(f"%{q}%"),
        FoodItem.is_custom == False,
    ).order_by(FoodItem.name).limit(15).all()

    # User's own custom foods
    custom_items = []
    if user_id:
        custom_items = FoodItem.query.filter(
            FoodItem.name.ilike(f"%{q}%"),
            FoodItem.is_custom == True,
            FoodItem.created_by_user_id == user_id,
        ).order_by(FoodItem.name).limit(10).all()

    all_items = custom_items + global_items  # custom first
    return [_food_item_payload(f) for f in all_items], None


def get_categories():
    rows = db.session.query(FoodItem.category).distinct().order_by(FoodItem.category).all()
    return [r[0] for r in rows if r[0]], None


def get_user_custom_foods(user_id):
    """Return all custom foods created by this user."""
    items = FoodItem.query.filter_by(
        is_custom=True,
        created_by_user_id=user_id,
    ).order_by(FoodItem.name).all()
    return [_food_item_payload(f) for f in items], None


def add_custom_food(user_id, data):
    """
    Phase 2: User adds a food not in the database.
    Required: name, calories_per_100g
    Optional: protein_per_100g, carbs_per_100g, fat_per_100g, serving_grams
    """
    name              = data.get("name", "").strip()
    calories_per_100g = data.get("calories_per_100g")
    protein_per_100g  = data.get("protein_per_100g")
    carbs_per_100g    = data.get("carbs_per_100g")
    fat_per_100g      = data.get("fat_per_100g")
    serving_grams     = data.get("serving_grams")   # optional default serving size

    if not name:
        return None, {"error": "Food name is required", "field": "name", "code": 400}
    if len(name) > 150:
        return None, {"error": "Food name is too long (max 150 characters)", "field": "name", "code": 400}
    if not calories_per_100g or float(calories_per_100g) < 0:
        return None, {"error": "Calories per 100g is required and must be 0 or more", "field": "calories_per_100g", "code": 400}

    # Check duplicate custom food for this user
    existing = FoodItem.query.filter_by(
        name=name,
        is_custom=True,
        created_by_user_id=user_id,
    ).first()
    if existing:
        return None, {"error": "You already have a custom food with that name", "field": "name", "code": 409}

    # Build unit support if serving_grams provided
    has_unit       = serving_grams is not None
    grams_per_unit = float(serving_grams) if serving_grams else None
    unit_label     = f"1 serving ({serving_grams}g)" if serving_grams else None

    food = FoodItem(
        name              = name,
        category          = "custom",
        calories_per_100g = float(calories_per_100g),
        protein_per_100g  = float(protein_per_100g)  if protein_per_100g  is not None else None,
        carbs_per_100g    = float(carbs_per_100g)    if carbs_per_100g    is not None else None,
        fat_per_100g      = float(fat_per_100g)      if fat_per_100g      is not None else None,
        has_unit          = has_unit,
        unit_label        = unit_label,
        grams_per_unit    = grams_per_unit,
        is_custom         = True,
        created_by_user_id = user_id,
    )
    db.session.add(food)
    db.session.commit()

    return {
        "message": "Custom food added",
        "food":    _food_item_payload(food),
    }, None


def delete_custom_food(user_id, food_id):
    """Delete a user's custom food (cannot delete global foods)."""
    food = FoodItem.query.get(food_id)
    if not food:
        return None, {"error": "Food item not found", "field": "food_id", "code": 404}
    if not food.is_custom or food.created_by_user_id != user_id:
        return None, {"error": "You can only delete your own custom foods", "field": "food_id", "code": 403}

    db.session.delete(food)
    db.session.commit()
    return {"message": "Custom food deleted"}, None


def get_recommendations(user_id):
    """Return plan food recommendations grouped by meal number."""
    user_plan = UserPlan.query.filter_by(user_id=user_id, is_active=True).first()
    if not user_plan:
        return None, {"error": "No active plan found", "field": "plan", "code": 404}

    recs = FoodRecommendation.query.filter_by(plan_id=user_plan.plan_id).all()
    meal1 = [_rec_payload(r) for r in recs if r.meal_number == 1]
    meal2 = [_rec_payload(r) for r in recs if r.meal_number == 2]

    return {"meal_1": meal1, "meal_2": meal2}, None


def log_food(user_id, data):
    """
    Log a meal entry.
    Phase 2: meal_number 1-5, optional meal_label.
    Body: {
        meal_number: 1-5,
        meal_label: "Pre-workout" (optional),
        items: [
            { food_item_id: int, grams: float }
            { food_item_id: int, units: float }
        ]
    }
    """
    meal_number = data.get("meal_number")
    meal_label  = data.get("meal_label", "").strip() if data.get("meal_label") else None
    items_data  = data.get("items", [])

    if not meal_number or not isinstance(meal_number, int) or meal_number < 1 or meal_number > 5:
        return None, {"error": "meal_number must be an integer between 1 and 5", "field": "meal_number", "code": 400}
    if not items_data:
        return None, {"error": "At least one food item is required", "field": "items", "code": 400}

    food_log = FoodLog.query.filter_by(
        user_id=user_id,
        date=local_today(),
        meal_number=meal_number,
    ).first()

    if not food_log:
        food_log = FoodLog(
            user_id     = user_id,
            date        = local_today(),
            meal_number = meal_number,
            meal_label  = meal_label,
            logged_at   = local_now().time(),
        )
        db.session.add(food_log)
        db.session.flush()
    elif meal_label:
        food_log.meal_label = meal_label

    for item_data in items_data:
        food_item_id = item_data.get("food_item_id")
        if not food_item_id:
            continue

        food_item = FoodItem.query.get(food_item_id)
        if not food_item:
            return None, {"error": f"Food item {food_item_id} not found", "field": "food_item_id", "code": 404}

        # Verify custom food belongs to this user if it's custom
        if food_item.is_custom and food_item.created_by_user_id != user_id:
            return None, {"error": "Cannot log another user's custom food", "field": "food_item_id", "code": 403}

        if "units" in item_data:
            grams = units_to_grams(food_item, item_data["units"])
            if grams is None:
                return None, {
                    "error": f"{food_item.name} does not support unit logging",
                    "field": "units", "code": 400,
                }
        elif "grams" in item_data:
            try:
                grams = float(item_data["grams"])
            except (TypeError, ValueError):
                return None, {"error": "grams must be a number", "field": "grams", "code": 400}
        else:
            return None, {"error": "Provide grams or units for each item", "field": "items", "code": 400}

        if grams <= 0:
            return None, {"error": "Amount must be greater than 0", "field": "grams", "code": 400}
        if grams > MAX_GRAMS_PER_ITEM:
            return None, {"error": f"Amount can't be more than {MAX_GRAMS_PER_ITEM} g for one item", "field": "grams", "code": 400}

        nutrition = calculate_nutrition(food_item, grams)

        log_item = FoodLogItem(
            food_log_id  = food_log.id,
            food_item_id = food_item.id,
            food_name    = food_item.name,
            grams        = grams,
            calories     = nutrition["calories"],
            protein      = nutrition["protein"],
            carbs        = nutrition["carbs"],
            fat          = nutrition["fat"],
        )
        db.session.add(log_item)

    db.session.commit()

    return {
        "message":     "Food logged successfully",
        "food_log_id": food_log.id,
        "totals": {
            "calories": food_log.total_calories(),
            "protein":  food_log.total_protein(),
            "carbs":    food_log.total_carbs(),
            "fat":      food_log.total_fat(),
        },
    }, None


def get_today_food(user_id):
    logs = FoodLog.query.filter_by(user_id=user_id, date=local_today())\
                        .order_by(FoodLog.meal_number).all()

    total_calories = sum(log.total_calories() for log in logs)
    total_protein  = sum(log.total_protein()  for log in logs)
    total_carbs    = sum(log.total_carbs()    for log in logs)
    total_fat      = sum(log.total_fat()      for log in logs)

    return {
        "date":   local_today().isoformat(),
        "meals":  [_food_log_payload(log) for log in logs],
        "totals": {
            "calories": round(total_calories, 1),
            "protein":  round(total_protein, 1),
            "carbs":    round(total_carbs, 1),
            "fat":      round(total_fat, 1),
        },
    }, None


def delete_food_item(user_id, item_id):
    item = FoodLogItem.query.get(item_id)
    if not item:
        return None, {"error": "Food log item not found", "field": "id", "code": 404}
    if item.food_log.user_id != user_id:
        return None, {"error": "Not authorised", "field": "id", "code": 403}

    db.session.delete(item)
    db.session.commit()
    return {"message": "Item deleted"}, None


# ── Private helpers ───────────────────────────────────────────────────────────

def _food_item_payload(f):
    return {
        "id":                f.id,
        "name":              f.name,
        "category":          f.category,
        "calories_per_100g": f.calories_per_100g,
        "protein_per_100g":  f.protein_per_100g,
        "carbs_per_100g":    f.carbs_per_100g,
        "fat_per_100g":      f.fat_per_100g,
        "has_unit":          f.has_unit,
        "unit_label":        f.unit_label,
        "grams_per_unit":    f.grams_per_unit,
        "is_custom":         f.is_custom,
    }


def _food_log_item_payload(item):
    return {
        "id":        item.id,
        "food_name": item.food_name,
        "grams":     item.grams,
        "calories":  item.calories,
        "protein":   item.protein,
        "carbs":     item.carbs,
        "fat":       item.fat,
    }


def _food_log_payload(log):
    # Build display label: custom label > "Meal N"
    label = log.meal_label or f"Meal {log.meal_number}"
    return {
        "id":          log.id,
        "meal_number": log.meal_number,
        "meal_label":  label,
        "logged_at":   log.logged_at.strftime("%H:%M") if log.logged_at else None,
        "items":       [_food_log_item_payload(i) for i in log.items],
        "totals": {
            "calories": log.total_calories(),
            "protein":  log.total_protein(),
            "carbs":    log.total_carbs(),
            "fat":      log.total_fat(),
        },
    }


def _rec_payload(r):
    return {
        "food_item_id": r.food_item_id,
        "name":         r.food_item.name,
        "category":     r.food_item.category,
        "notes":        r.notes,
        "calories_per_100g": r.food_item.calories_per_100g,
        "protein_per_100g":  r.food_item.protein_per_100g,
        "has_unit":     r.food_item.has_unit,
        "unit_label":   r.food_item.unit_label,
        "grams_per_unit": r.food_item.grams_per_unit,
    }