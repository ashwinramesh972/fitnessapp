from models import (Plan, WorkoutDay, Exercise,
                    FoodRecommendation, FoodItem)
from extensions import db


def seed_plan():
    if Plan.query.first():
        print("Plan already seeded — skipping")
        return

    # ── Create the Plan ───────────────────────────────────────────────────────
    plan = Plan(
        name="4 Month Cut — Sleeper Build",
        description=(
            "16-week fat loss plan designed to take you from 85kg to 68-72kg. "
            "5-day Push/Pull/Legs split. 2 meals/day intermittent fasting protocol. "
            "Target: confident sleeper build with visible definition."
        ),
        duration_weeks=16,
        goal="Fat Loss",
        is_active=True,
    )
    db.session.add(plan)
    db.session.flush()  # get plan.id without committing

    # ════════════════════════════════════════════════════════════════════
    # WORKOUT DAYS
    # day_of_week: 0=Monday 1=Tuesday 2=Wednesday 3=Thursday 4=Friday
    #              5=Saturday 6=Sunday
    # ════════════════════════════════════════════════════════════════════

    days_data = [
        {
            "day_of_week": 0,
            "workout_type": "Push",
            "focus": "Chest · Shoulders · Triceps",
            "is_rest_day": False,
            "exercises": [
                {
                    "name": "Flat Barbell Bench Press",
                    "order_index": 1,
                    "p1_sets": 4, "p1_reps": "12-15", "p1_weight_kg": 60.0,  "p1_rest_seconds": 75,
                    "p2_sets": 4, "p2_reps": "10-12", "p2_weight_kg": 70.0,  "p2_rest_seconds": 75,
                    "notes": "Control the descent — 2 sec down",
                },
                {
                    "name": "Incline Dumbbell Press",
                    "order_index": 2,
                    "p1_sets": 3, "p1_reps": "12-15", "p1_weight_kg": 16.0,  "p1_rest_seconds": 75,
                    "p2_sets": 3, "p2_reps": "10-12", "p2_weight_kg": 20.0,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Cable Chest Flye",
                    "order_index": 3,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "15",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": "Light weight — feel the stretch",
                },
                {
                    "name": "Dumbbell Shoulder Press",
                    "order_index": 4,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 14.0,  "p1_rest_seconds": 75,
                    "p2_sets": 3, "p2_reps": "10-12", "p2_weight_kg": 18.0,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Lateral Raises",
                    "order_index": 5,
                    "p1_sets": 4, "p1_reps": "15-20", "p1_weight_kg": 8.0,   "p1_rest_seconds": 45,
                    "p2_sets": 4, "p2_reps": "15-20", "p2_weight_kg": 10.0,  "p2_rest_seconds": 45,
                    "notes": "No swinging — strict form",
                },
                {
                    "name": "Tricep Pushdown (Cable)",
                    "order_index": 6,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "12-15", "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": None,
                },
                {
                    "name": "Overhead Tricep Extension",
                    "order_index": 7,
                    "p1_sets": 3, "p1_reps": "12-15", "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "12",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": None,
                },
            ],
        },
        {
            "day_of_week": 1,
            "workout_type": "Pull",
            "focus": "Back · Biceps · Rear Delts",
            "is_rest_day": False,
            "exercises": [
                {
                    "name": "Deadlift",
                    "order_index": 1,
                    "p1_sets": 3, "p1_reps": "8-10",  "p1_weight_kg": 110.0, "p1_rest_seconds": 120,
                    "p2_sets": 3, "p2_reps": "6-8",   "p2_weight_kg": 130.0, "p2_rest_seconds": 120,
                    "notes": "Keep moderate — not max during cut",
                },
                {
                    "name": "Bent Over Barbell Row",
                    "order_index": 2,
                    "p1_sets": 4, "p1_reps": "12",    "p1_weight_kg": 60.0,  "p1_rest_seconds": 90,
                    "p2_sets": 4, "p2_reps": "10-12", "p2_weight_kg": 75.0,  "p2_rest_seconds": 90,
                    "notes": None,
                },
                {
                    "name": "Wide Grip Lat Pulldown",
                    "order_index": 3,
                    "p1_sets": 4, "p1_reps": "12-15", "p1_weight_kg": None,  "p1_rest_seconds": 75,
                    "p2_sets": 4, "p2_reps": "10-12", "p2_weight_kg": None,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Seated Cable Row",
                    "order_index": 4,
                    "p1_sets": 3, "p1_reps": "12-15", "p1_weight_kg": None,  "p1_rest_seconds": 75,
                    "p2_sets": 3, "p2_reps": "12",    "p2_weight_kg": None,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Face Pulls",
                    "order_index": 5,
                    "p1_sets": 3, "p1_reps": "20",    "p1_weight_kg": None,  "p1_rest_seconds": 45,
                    "p2_sets": 3, "p2_reps": "20",    "p2_weight_kg": None,  "p2_rest_seconds": 45,
                    "notes": "Light — rear delt and rotator cuff",
                },
                {
                    "name": "Barbell Curl",
                    "order_index": 6,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 30.0,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "10-12", "p2_weight_kg": 35.0,  "p2_rest_seconds": 60,
                    "notes": None,
                },
                {
                    "name": "Hammer Curl",
                    "order_index": 7,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 14.0,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "12",    "p2_weight_kg": 16.0,  "p2_rest_seconds": 60,
                    "notes": None,
                },
            ],
        },
        {
            "day_of_week": 2,
            "workout_type": "Legs + Core",
            "focus": "Quads · Hamstrings · Calves · Abs",
            "is_rest_day": False,
            "exercises": [
                {
                    "name": "Leg Press",
                    "order_index": 1,
                    "p1_sets": 4, "p1_reps": "15",    "p1_weight_kg": 100.0, "p1_rest_seconds": 90,
                    "p2_sets": 4, "p2_reps": "12-15", "p2_weight_kg": 120.0, "p2_rest_seconds": 90,
                    "notes": None,
                },
                {
                    "name": "Romanian Deadlift",
                    "order_index": 2,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 70.0,  "p1_rest_seconds": 90,
                    "p2_sets": 3, "p2_reps": "10-12", "p2_weight_kg": 80.0,  "p2_rest_seconds": 90,
                    "notes": "Feel the hamstring stretch",
                },
                {
                    "name": "Leg Extension",
                    "order_index": 3,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "15",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": None,
                },
                {
                    "name": "Leg Curl",
                    "order_index": 4,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "15",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": None,
                },
                {
                    "name": "Standing Calf Raise",
                    "order_index": 5,
                    "p1_sets": 4, "p1_reps": "20",    "p1_weight_kg": None,  "p1_rest_seconds": 45,
                    "p2_sets": 4, "p2_reps": "20",    "p2_weight_kg": None,  "p2_rest_seconds": 45,
                    "notes": None,
                },
                {
                    "name": "Plank Hold",
                    "order_index": 6,
                    "p1_sets": 3, "p1_reps": "45 sec", "p1_weight_kg": None, "p1_rest_seconds": 45,
                    "p2_sets": 3, "p2_reps": "60 sec", "p2_weight_kg": None, "p2_rest_seconds": 45,
                    "notes": "Bodyweight",
                },
                {
                    "name": "Hanging Knee Raise",
                    "order_index": 7,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "15",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": "Bodyweight",
                },
                {
                    "name": "Cable Crunch",
                    "order_index": 8,
                    "p1_sets": 3, "p1_reps": "20",    "p1_weight_kg": None,  "p1_rest_seconds": 45,
                    "p2_sets": 3, "p2_reps": "20",    "p2_weight_kg": None,  "p2_rest_seconds": 45,
                    "notes": "Light weight",
                },
            ],
        },
        {
            "day_of_week": 3,
            "workout_type": "Push (Variation)",
            "focus": "Shoulders · Chest · Triceps",
            "is_rest_day": False,
            "exercises": [
                {
                    "name": "Incline Barbell Press",
                    "order_index": 1,
                    "p1_sets": 4, "p1_reps": "12",    "p1_weight_kg": 55.0,  "p1_rest_seconds": 90,
                    "p2_sets": 4, "p2_reps": "10-12", "p2_weight_kg": 65.0,  "p2_rest_seconds": 90,
                    "notes": None,
                },
                {
                    "name": "Seated Dumbbell Shoulder Press",
                    "order_index": 2,
                    "p1_sets": 4, "p1_reps": "12",    "p1_weight_kg": 16.0,  "p1_rest_seconds": 75,
                    "p2_sets": 4, "p2_reps": "10-12", "p2_weight_kg": 20.0,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Pec Deck Machine",
                    "order_index": 3,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "15",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": None,
                },
                {
                    "name": "Arnold Press",
                    "order_index": 4,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 12.0,  "p1_rest_seconds": 75,
                    "p2_sets": 3, "p2_reps": "12",    "p2_weight_kg": 14.0,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Rear Delt Flye (Machine)",
                    "order_index": 5,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "15",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": "Light — focus on rear delt",
                },
                {
                    "name": "Skull Crushers",
                    "order_index": 6,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 30.0,  "p1_rest_seconds": 75,
                    "p2_sets": 3, "p2_reps": "10-12", "p2_weight_kg": 35.0,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Bodyweight Dips",
                    "order_index": 7,
                    "p1_sets": 3, "p1_reps": "12-15", "p1_weight_kg": 0.0,   "p1_rest_seconds": 75,
                    "p2_sets": 3, "p2_reps": "12-15", "p2_weight_kg": 0.0,   "p2_rest_seconds": 75,
                    "notes": "Bodyweight — lean forward for chest",
                },
            ],
        },
        {
            "day_of_week": 4,
            "workout_type": "Pull + Arms",
            "focus": "Back · Biceps · Forearms",
            "is_rest_day": False,
            "exercises": [
                {
                    "name": "Pull-Ups",
                    "order_index": 1,
                    "p1_sets": 4, "p1_reps": "8-12",  "p1_weight_kg": 0.0,   "p1_rest_seconds": 90,
                    "p2_sets": 4, "p2_reps": "8-12",  "p2_weight_kg": 0.0,   "p2_rest_seconds": 90,
                    "notes": "Use assisted machine if needed",
                },
                {
                    "name": "Single Arm Dumbbell Row",
                    "order_index": 2,
                    "p1_sets": 4, "p1_reps": "12 each", "p1_weight_kg": 22.0, "p1_rest_seconds": 75,
                    "p2_sets": 4, "p2_reps": "12 each", "p2_weight_kg": 26.0, "p2_rest_seconds": 75,
                    "notes": "Full range of motion",
                },
                {
                    "name": "Reverse Grip Pulldown",
                    "order_index": 3,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 75,
                    "p2_sets": 3, "p2_reps": "12-15", "p2_weight_kg": None,  "p2_rest_seconds": 75,
                    "notes": None,
                },
                {
                    "name": "Incline Dumbbell Curl",
                    "order_index": 4,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 12.0,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "12",    "p2_weight_kg": 14.0,  "p2_rest_seconds": 60,
                    "notes": "Full stretch at bottom",
                },
                {
                    "name": "Concentration Curl (Cable)",
                    "order_index": 5,
                    "p1_sets": 3, "p1_reps": "15",    "p1_weight_kg": None,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "15",    "p2_weight_kg": None,  "p2_rest_seconds": 60,
                    "notes": "Light — peak contraction",
                },
                {
                    "name": "Reverse Curl",
                    "order_index": 6,
                    "p1_sets": 3, "p1_reps": "12",    "p1_weight_kg": 20.0,  "p1_rest_seconds": 60,
                    "p2_sets": 3, "p2_reps": "12",    "p2_weight_kg": 22.0,  "p2_rest_seconds": 60,
                    "notes": "Forearm and brachialis",
                },
                {
                    "name": "Wrist Curls",
                    "order_index": 7,
                    "p1_sets": 2, "p1_reps": "20",    "p1_weight_kg": None,  "p1_rest_seconds": 45,
                    "p2_sets": 2, "p2_reps": "20",    "p2_weight_kg": None,  "p2_rest_seconds": 45,
                    "notes": "Light",
                },
            ],
        },
        {
            "day_of_week": 5,
            "workout_type": "Active Recovery",
            "focus": "Light Walk · Stretching",
            "is_rest_day": True,
            "exercises": [],
        },
        {
            "day_of_week": 6,
            "workout_type": "Rest",
            "focus": "Full Rest · Recovery · Food Prep",
            "is_rest_day": True,
            "exercises": [],
        },
    ]

    # ── Insert WorkoutDays and Exercises ─────────────────────────────────────
    for day_data in days_data:
        workout_day = WorkoutDay(
            plan_id=plan.id,
            day_of_week=day_data["day_of_week"],
            workout_type=day_data["workout_type"],
            focus=day_data["focus"],
            is_rest_day=day_data["is_rest_day"],
        )
        db.session.add(workout_day)
        db.session.flush()

        for ex_data in day_data["exercises"]:
            exercise = Exercise(
                workout_day_id=workout_day.id,
                name=ex_data["name"],
                order_index=ex_data["order_index"],
                p1_sets=ex_data["p1_sets"],
                p1_reps=ex_data["p1_reps"],
                p1_weight_kg=ex_data["p1_weight_kg"],
                p1_rest_seconds=ex_data["p1_rest_seconds"],
                p2_sets=ex_data["p2_sets"],
                p2_reps=ex_data["p2_reps"],
                p2_weight_kg=ex_data["p2_weight_kg"],
                p2_rest_seconds=ex_data["p2_rest_seconds"],
                notes=ex_data["notes"],
            )
            db.session.add(exercise)

    # ── Food Recommendations for this plan ────────────────────────────────────
    recommendations = [
        # Meal 1 recommendations
        ("Whole Egg",                    1, "4 whole eggs"),
        ("Soy Chunks (dry)",             1, "30g dry — max per day"),
        ("Green Gram / Moong (dry)",     1, "50g dry"),
        ("Curd / Yogurt (full fat)",     1, "200g"),
        ("White Rice (dry)",             1, "100g dry or 2 rotis"),
        ("Peanuts",                      1, "10g"),
        # Meal 2 recommendations
        ("Fish (Generic)",               2, "200g — use if you don't know the fish"),
        ("Rohu",                         2, "200g cooked"),
        ("Sardine (Mathi)",              2, "200g — great protein"),
        ("Mackerel (Ayala)",             2, "200g cooked"),
        ("Chicken Breast (cooked)",      2, "150g — 1-2x per week"),
        ("Paneer",                       2, "100g — 2-3x per week"),
        ("Curd / Yogurt (full fat)",     2, "150g"),
        ("Roti / Chapati (no oil)",      2, "1 roti"),
    ]

    for food_name, meal_num, notes in recommendations:
        food_item = FoodItem.query.filter_by(name=food_name).first()
        if food_item:
            rec = FoodRecommendation(
                plan_id=plan.id,
                food_item_id=food_item.id,
                meal_number=meal_num,
                notes=notes,
            )
            db.session.add(rec)

    db.session.commit()

    total_exercises = sum(len(d["exercises"]) for d in days_data)
    print(f"✅ Seeded plan: '{plan.name}'")
    print(f"   → {len(days_data)} workout days")
    print(f"   → {total_exercises} exercises")
    print(f"   → {len(recommendations)} food recommendations")