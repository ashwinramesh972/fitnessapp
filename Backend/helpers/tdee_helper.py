# helpers/tdee_helper.py

ACTIVITY_MULTIPLIERS = {
    "sedentary":   1.2,
    "light":       1.375,
    "moderate":    1.55,
    "active":      1.725,
    "very_active": 1.9,
}

def calculate_bmr(weight_kg, height_cm, age):
    """Mifflin-St Jeor equation for males"""
    return round(10 * weight_kg + 6.25 * height_cm - 5 * age + 5, 2)

def calculate_tdee(bmr, activity_level):
    multiplier = ACTIVITY_MULTIPLIERS.get(activity_level, 1.55)
    return round(bmr * multiplier, 2)
