# helpers/calorie_helper.py

def calculate_nutrition(food_item, grams):
    factor = grams / 100
    return {
        "calories": round(food_item.calories_per_100g * factor, 1),
        "protein":  round((food_item.protein_per_100g or 0) * factor, 1),
        "carbs":    round((food_item.carbs_per_100g or 0) * factor, 1),
        "fat":      round((food_item.fat_per_100g or 0) * factor, 1),
    }

def units_to_grams(food_item, quantity):
    if not food_item.has_unit or not food_item.grams_per_unit:
        return None
    return food_item.grams_per_unit * quantity