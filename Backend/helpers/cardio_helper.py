MET_VALUES = {
    "walk":     3.5,
    "jog":      7.0,
    "run":      9.8,
    "cricket":  4.8,
    "cycling":  6.0,
    "other":    4.0,
}

def calculate_calories_burned(activity_type, duration_minutes, weight_kg):
    """
    MET formula: calories = MET × weight_kg × duration_hours
    """
    actual_weight = weight_kg if weight_kg is not None else 85.0
    met = MET_VALUES.get(activity_type.lower(), 4.0)
    duration_hours = max(0, duration_minutes) / 60
    calories = met * actual_weight * duration_hours
    
    return round(calories, 1)