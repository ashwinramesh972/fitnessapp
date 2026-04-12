# modules/food/control.py

from datetime import date, datetime
from extensions import db
from models import FoodItem, FoodLog, FoodLogItem, FoodRecommendation, UserPlan
from helpers.calorie_helper import calculate_nutrition, units_to_grams
from datetime import date as _date, timedelta
from sqlalchemy import and_
 
def get_food_history(user_id, days=30):
    """
    Return food logs for the last N days, grouped by date.
    Newest day first.
    """
    since = _date.today() - timedelta(days=days)
 
    logs = FoodLog.query.filter(
        and_(
            FoodLog.user_id == user_id,
            FoodLog.date >= since,
        )
    ).order_by(FoodLog.date.desc()).all()
 
    # Group by date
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


def search_food(query):
    """Search food items by name (case-insensitive)"""
    if not query or len(query.strip()) < 1:
        return None, {"error": "Search query is required", "field": "q", "code": 400}

    items = FoodItem.query.filter(
        FoodItem.name.ilike(f"%{query.strip()}%")
    ).order_by(FoodItem.name).limit(20).all()

    return [_food_item_payload(f) for f in items], None


def get_categories():
    rows = db.session.query(FoodItem.category).distinct().order_by(FoodItem.category).all()
    return [r[0] for r in rows if r[0]], None


def get_recommendations(user_id):
    """Return plan food recommendations grouped by meal number"""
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
    Body: {
        meal_number: 1 or 2,
        items: [
            { food_item_id: int, grams: float }           ← by grams
            { food_item_id: int, units: float }           ← by units (e.g. 3 eggs)
        ]
    }
    """
    meal_number = data.get("meal_number")
    items_data  = data.get("items", [])

    if meal_number not in [1, 2]:
        return None, {"error": "meal_number must be 1 or 2", "field": "meal_number", "code": 400}
    if not items_data:
        return None, {"error": "At least one food item is required", "field": "items", "code": 400}

    # ── Get or create FoodLog for this meal today ─────────────────────
    food_log = FoodLog.query.filter_by(
        user_id=user_id,
        date=date.today(),
        meal_number=meal_number,
    ).first()

    if not food_log:
        food_log = FoodLog(
            user_id     = user_id,
            date        = date.today(),
            meal_number = meal_number,
            logged_at   = datetime.now().time(),
        )
        db.session.add(food_log)
        db.session.flush()

    # ── Add items ─────────────────────────────────────────────────────
    for item_data in items_data:
        food_item_id = item_data.get("food_item_id")
        if not food_item_id:
            continue

        food_item = FoodItem.query.get(food_item_id)
        if not food_item:
            return None, {"error": f"FoodItem {food_item_id} not found", "field": "food_item_id", "code": 404}

        # Resolve grams
        if "units" in item_data:
            grams = units_to_grams(food_item, item_data["units"])
            if grams is None:
                return None, {
                    "error": f"{food_item.name} does not support unit logging",
                    "field": "units", "code": 400,
                }
        elif "grams" in item_data:
            grams = float(item_data["grams"])
        else:
            return None, {"error": "Provide grams or units for each item", "field": "items", "code": 400}

        if grams <= 0:
            return None, {"error": "grams must be greater than 0", "field": "grams", "code": 400}

        # Calculate nutrition (snapshot at log time)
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
    logs = FoodLog.query.filter_by(user_id=user_id, date=date.today()).all()

    total_calories = sum(log.total_calories() for log in logs)
    total_protein  = sum(log.total_protein()  for log in logs)
    total_carbs    = sum(log.total_carbs()    for log in logs)
    total_fat      = sum(log.total_fat()      for log in logs)

    return {
        "date":   date.today().isoformat(),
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

    # Ensure ownership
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
    return {
        "id":          log.id,
        "meal_number": log.meal_number,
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
