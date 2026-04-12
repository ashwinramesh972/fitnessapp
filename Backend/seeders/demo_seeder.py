# seeders/demo_seeder.py
#
# Seeds 14 days of realistic demo data across every table so you can
# immediately verify all screens, charts, and dashboard calculations.
#
# Run with:   flask seed-demo
# Safe to run multiple times — checks for existing demo user first.
#
# What gets created:
#   User          → username: demo  /  password: demo123
#   UserDetails   → 25yo, 175cm, 85kg start, 70kg target, moderate activity
#   UserPlan      → linked to existing plan, start_date = 14 days ago
#   WeightLog     → 2 Monday weigh-ins (Week 1: 85.0kg, Week 2: 83.8kg)
#   FoodLog       → Meal 1 + Meal 2 every day for 14 days
#   FoodLogItem   → 3-4 items per meal, realistic Kerala diet
#   WaterLog      → 4-6 entries per day (total ~2.5–3L)
#   CardioLog     → Activity on 10 of 14 days (walk/cricket/jog mix)
#   SleepLog      → Main sleep every night + occasional nap
#   DailyNote     → Journal entry every day
#   WorkoutLog    → Mon–Fri sessions (rest on Sat/Sun)
#   SetLog        → All exercises per session with actuals near targets

import random
from datetime import date, timedelta, time as dtime

from werkzeug.security import generate_password_hash

from extensions import db
from models import (
    User, UserDetails, UserPlan,
    Plan, WorkoutDay, Exercise,
    FoodItem, FoodLog, FoodLogItem,
    WaterLog, CardioLog,
    SleepLog, DailyNote,
    WeightLog, WorkoutLog, SetLog,
)
from helpers.tdee_helper import calculate_bmr, calculate_tdee
from helpers.calorie_helper import calculate_nutrition
from helpers.cardio_helper import calculate_calories_burned
from helpers.sleep_helper import calculate_sleep_hours

# ── Constants ─────────────────────────────────────────────────────────────────

DEMO_USERNAME   = "demo"
DEMO_PASSWORD   = "demo123"
DEMO_EMAIL      = "demo@fitos.app"
DEMO_FIRST_NAME = "Ashwin"
DEMO_LAST_NAME  = "Kumar"
DEMO_AGE        = 25
DEMO_HEIGHT     = 175.0   # cm
DEMO_START_WT   = 85.0    # kg
DEMO_TARGET_WT  = 70.0    # kg
DEMO_ACTIVITY   = "moderate"

TODAY           = date.today()
START_DATE      = TODAY - timedelta(days=13)   # 14 days ago = Day 1

random.seed(42)   # deterministic so re-runs produce same data


# ── Main entry point ──────────────────────────────────────────────────────────

def seed_demo():
    # Guard — don't double-seed
    existing = User.query.filter_by(username=DEMO_USERNAME).first()
    if existing:
        print(f"Demo user '{DEMO_USERNAME}' already exists — skipping.")
        print("  To re-seed: delete the demo user from the DB first.")
        return

    print("🌱 Seeding demo data ...")

    user    = _seed_user()
    plan    = _get_or_warn_plan()
    if plan is None:
        return

    user_plan = _seed_user_plan(user, plan)
    _seed_weight_logs(user, user_plan)
    _seed_14_days(user, plan, user_plan)

    db.session.commit()

    print(f"\n✅ Demo seeding complete!")
    print(f"   Login  →  username: {DEMO_USERNAME}  /  password: {DEMO_PASSWORD}")
    print(f"   Period →  {START_DATE.isoformat()} → {TODAY.isoformat()} (14 days)")


# ── User ──────────────────────────────────────────────────────────────────────

def _seed_user():
    bmr  = calculate_bmr(DEMO_START_WT, DEMO_HEIGHT, DEMO_AGE)
    tdee = calculate_tdee(bmr, DEMO_ACTIVITY)

    user = User(
        username=DEMO_USERNAME,
        password=generate_password_hash(DEMO_PASSWORD),
    )
    db.session.add(user)
    db.session.flush()

    details = UserDetails(
        user_id        = user.id,
        first_name     = DEMO_FIRST_NAME,
        last_name      = DEMO_LAST_NAME,
        email          = DEMO_EMAIL,
        age            = DEMO_AGE,
        height         = DEMO_HEIGHT,
        start_weight   = DEMO_START_WT,
        current_weight = 83.8,   # after 2 weeks of cutting
        target_weight  = DEMO_TARGET_WT,
        activity_level = DEMO_ACTIVITY,
        bmr            = bmr,
        tdee           = tdee,
    )
    db.session.add(details)
    db.session.flush()

    print(f"  ✓ User created  →  id={user.id}  BMR={bmr}  TDEE={tdee}")
    return user


# ── Plan link ─────────────────────────────────────────────────────────────────

def _get_or_warn_plan():
    plan = Plan.query.first()
    if not plan:
        print("  ✗ No plan found in DB. Run 'flask seed' first to seed foods + plan.")
        return None
    print(f"  ✓ Using plan → '{plan.name}'")
    return plan


def _seed_user_plan(user, plan):
    user_plan = UserPlan(
        user_id    = user.id,
        plan_id    = plan.id,
        start_date = START_DATE,
        is_active  = True,
    )
    db.session.add(user_plan)
    db.session.flush()
    print(f"  ✓ UserPlan created  →  start={START_DATE.isoformat()}")
    return user_plan


# ── Weight logs (Monday weigh-ins) ────────────────────────────────────────────

def _seed_weight_logs(user, user_plan):
    weigh_ins = [
        # (days_offset_from_start, weight_kg, week_number)
        (0,  85.0, 1),   # Monday of week 1 (Day 1)
        (7,  83.8, 2),   # Monday of week 2 (Day 8)
    ]

    for offset, weight, week_num in weigh_ins:
        log_date = START_DATE + timedelta(days=offset)
        # Only seed if that day is actually Monday (day_of_week == 0)
        # If START_DATE isn't Monday we still seed it — it's demo data
        wl = WeightLog(
            user_id     = user.id,
            week_number = week_num,
            date        = log_date,
            weight      = weight,
            notes       = f"Week {week_num} weigh-in",
        )
        db.session.add(wl)

    print(f"  ✓ WeightLogs seeded  →  85.0kg (W1) → 83.8kg (W2)")


# ── Daily data across 14 days ────────────────────────────────────────────────

def _seed_14_days(user, plan, user_plan):
    # Fetch workout days for this plan (keyed by day_of_week 0–6)
    workout_days = {
        wd.day_of_week: wd
        for wd in WorkoutDay.query.filter_by(plan_id=plan.id).all()
    }

    # Fetch food items we'll use for meal logging
    food_map = _build_food_map()

    counts = dict(food=0, water=0, cardio=0, sleep=0, notes=0, workout=0)

    for day_offset in range(14):
        current_date = START_DATE + timedelta(days=day_offset)
        dow = current_date.weekday()   # 0=Mon … 6=Sun

        # Phase: weeks 1–2 → phase 1; weeks 3+ → phase 2
        weeks_elapsed = day_offset // 7
        phase = 1 if weeks_elapsed < 2 else 2

        # --- Food ---
        _seed_food_day(user, current_date, food_map, counts)

        # --- Water ---
        _seed_water_day(user, current_date, counts)

        # --- Cardio (skip Sunday + some days randomly for realism) ---
        if dow != 6 and random.random() > 0.25:
            _seed_cardio_day(user, current_date, dow, counts)

        # --- Sleep ---
        _seed_sleep_day(user, current_date, counts)

        # --- Journal ---
        _seed_note_day(user, current_date, day_offset, counts)

        # --- Workout (Mon–Fri only, skip rest days) ---
        if dow in workout_days and not workout_days[dow].is_rest_day:
            _seed_workout_day(user, current_date, workout_days[dow], phase, counts)

    print(f"  ✓ FoodLogs      → {counts['food']} meal entries")
    print(f"  ✓ WaterLogs     → {counts['water']} intake entries")
    print(f"  ✓ CardioLogs    → {counts['cardio']} sessions")
    print(f"  ✓ SleepLogs     → {counts['sleep']} entries")
    print(f"  ✓ DailyNotes    → {counts['notes']} journal entries")
    print(f"  ✓ WorkoutLogs   → {counts['workout']} sessions")


# ── Food ──────────────────────────────────────────────────────────────────────

def _build_food_map():
    """Return a dict of name → FoodItem for items we want to use."""
    names = [
        "Whole Egg",
        "Soy Chunks (dry)",
        "Green Gram / Moong Dal (dry)",
        "Curd / Yogurt (full fat)",
        "White Rice (dry)",
        "Peanuts",
        "Rohu",
        "Sardine (Mathi)",
        "Mackerel (Ayala)",
        "Chicken Breast (cooked)",
        "Paneer",
        "Roti / Chapati (no oil)",
        "Fish (Generic)",
        "Oats (dry)",
        "Banana",
        "Spinach",
        "Coconut Oil",
    ]
    items = FoodItem.query.filter(FoodItem.name.in_(names)).all()
    return {item.name: item for item in items}


# Meal templates: list of (food_name, grams_or_units, use_units)
MEAL1_TEMPLATES = [
    [
        ("Whole Egg",                   4,   True),
        ("Soy Chunks (dry)",            30,  False),
        ("Curd / Yogurt (full fat)",    200, False),
        ("Oats (dry)",                  50,  False),
    ],
    [
        ("Whole Egg",                   3,   True),
        ("Green Gram / Moong Dal (dry)", 50, False),
        ("Curd / Yogurt (full fat)",    200, False),
        ("Peanuts",                     15,  False),
    ],
    [
        ("Whole Egg",                   4,   True),
        ("Soy Chunks (dry)",            30,  False),
        ("White Rice (dry)",            80,  False),
        ("Spinach",                     100, False),
    ],
    [
        ("Whole Egg",                   3,   True),
        ("Oats (dry)",                  60,  False),
        ("Banana",                      1,   True),
        ("Peanuts",                     10,  False),
    ],
]

MEAL2_TEMPLATES = [
    [
        ("Rohu",                        200, False),
        ("White Rice (dry)",            100, False),
        ("Curd / Yogurt (full fat)",    150, False),
        ("Coconut Oil",                 1,   True),
    ],
    [
        ("Sardine (Mathi)",             200, False),
        ("Roti / Chapati (no oil)",     2,   True),
        ("Curd / Yogurt (full fat)",    150, False),
    ],
    [
        ("Mackerel (Ayala)",            200, False),
        ("White Rice (dry)",            100, False),
        ("Spinach",                     80,  False),
    ],
    [
        ("Chicken Breast (cooked)",     150, False),
        ("White Rice (dry)",            100, False),
        ("Curd / Yogurt (full fat)",    150, False),
    ],
    [
        ("Fish (Generic)",              200, False),
        ("Roti / Chapati (no oil)",     2,   True),
        ("Paneer",                      80,  False),
    ],
]


def _seed_food_day(user, current_date, food_map, counts):
    day_seed = (current_date - START_DATE).days

    for meal_number, templates in [(1, MEAL1_TEMPLATES), (2, MEAL2_TEMPLATES)]:
        template = templates[day_seed % len(templates)]

        food_log = FoodLog(
            user_id     = user.id,
            date        = current_date,
            meal_number = meal_number,
            logged_at   = dtime(8, 0) if meal_number == 1 else dtime(19, 30),
        )
        db.session.add(food_log)
        db.session.flush()

        for food_name, quantity, use_units in template:
            food_item = food_map.get(food_name)
            if not food_item:
                continue

            if use_units and food_item.has_unit and food_item.grams_per_unit:
                grams = food_item.grams_per_unit * quantity
            else:
                grams = float(quantity)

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

        counts["food"] += 1


# ── Water ─────────────────────────────────────────────────────────────────────

# Each tuple: (hour, minute, amount_ml)
WATER_PATTERNS = [
    [(7, 30, 500), (10, 0, 250), (13, 0, 500), (16, 0, 250), (19, 0, 500), (21, 30, 500)],
    [(7, 0,  500), (9, 30, 250), (12, 0, 500), (15, 30, 250), (18, 0, 500), (20, 0, 250)],
    [(6, 45, 750), (10, 30, 250), (13, 30, 500), (17, 0, 250), (20, 30, 500)],
    [(7, 15, 500), (11, 0, 500), (14, 0, 250), (16, 30, 500), (19, 30, 250), (22, 0, 250)],
]


def _seed_water_day(user, current_date, counts):
    day_seed = (current_date - START_DATE).days
    pattern  = WATER_PATTERNS[day_seed % len(WATER_PATTERNS)]

    for hour, minute, amount_ml in pattern:
        wl = WaterLog(
            user_id   = user.id,
            date      = current_date,
            amount_ml = amount_ml,
            logged_at = dtime(hour, minute),
        )
        db.session.add(wl)
        counts["water"] += 1


# ── Cardio ────────────────────────────────────────────────────────────────────

CARDIO_SESSIONS = [
    ("walk",    45,  None,  "Morning walk"),
    ("cricket", 90,  None,  "Evening cricket match"),
    ("jog",     30,  4.5,   "Light jog around the block"),
    ("walk",    60,  5.0,   "Long evening walk"),
    ("cycling", 40,  None,  "Cycling session"),
    ("jog",     25,  3.5,   "Short jog"),
    ("walk",    35,  None,  "Post-dinner walk"),
]


def _seed_cardio_day(user, current_date, dow, counts):
    day_seed = (current_date - START_DATE).days
    session  = CARDIO_SESSIONS[day_seed % len(CARDIO_SESSIONS)]
    activity_type, duration_minutes, distance_km, notes = session

    calories = calculate_calories_burned(activity_type, duration_minutes, 84.0)

    cl = CardioLog(
        user_id          = user.id,
        date             = current_date,
        activity_type    = activity_type,
        duration_minutes = duration_minutes,
        distance_km      = distance_km,
        calories_burned  = calories,
        notes            = notes,
    )
    db.session.add(cl)
    counts["cardio"] += 1


# ── Sleep ─────────────────────────────────────────────────────────────────────

SLEEP_PATTERNS = [
    # (from_time, to_time, sleep_type, nap_from, nap_to)
    ("22:30", "06:00", "main", None,    None),
    ("23:00", "06:30", "main", "13:30", "14:15"),
    ("22:00", "05:45", "main", None,    None),
    ("23:30", "07:00", "main", "14:00", "14:45"),
    ("22:15", "06:15", "main", None,    None),
    ("22:45", "06:00", "main", "13:00", "13:30"),
    ("23:00", "07:30", "main", None,    None),
]


def _seed_sleep_day(user, current_date, counts):
    day_seed = (current_date - START_DATE).days
    pattern  = SLEEP_PATTERNS[day_seed % len(SLEEP_PATTERNS)]
    from_t, to_t, sleep_type, nap_from, nap_to = pattern

    hours = calculate_sleep_hours(from_t, to_t)
    sl = SleepLog(
        user_id        = user.id,
        date           = current_date,
        sleep_type     = sleep_type,
        from_time      = from_t,
        to_time        = to_t,
        duration_hours = hours,
        notes          = None,
    )
    db.session.add(sl)
    counts["sleep"] += 1

    # Add nap if this pattern has one
    if nap_from and nap_to:
        nap_hours = calculate_sleep_hours(nap_from, nap_to)
        nap = SleepLog(
            user_id        = user.id,
            date           = current_date,
            sleep_type     = "nap",
            from_time      = nap_from,
            to_time        = nap_to,
            duration_hours = nap_hours,
            notes          = "Afternoon nap",
        )
        db.session.add(nap)
        counts["sleep"] += 1


# ── Daily notes ───────────────────────────────────────────────────────────────

WORK_DONE_POOL = [
    "Finished the food logging module and tested all endpoints with Postman.",
    "Built the workout today screen — phase-aware targets are rendering correctly.",
    "Fixed the FoodPage meals/logs key mismatch bug. Data is showing up now.",
    "Implemented the cardio page with the MET calorie estimator preview.",
    "Worked through Flask-Migrate and got the full schema upgrade running cleanly.",
    "Set up the sleep log modal with proper HH:MM validation on the frontend.",
    "Debugged the workoutApi mapping — sets/reps fields were mismatched.",
    "Wrote the demo seeder to populate 14 days of realistic test data.",
    "Reviewed all API endpoints against the docs — aligned field names end-to-end.",
    "Refactored the dashboard calorie equation to handle edge cases properly.",
    "Added the cardio tab to the bottom nav and wired up the new CardioPage.",
    "Replaced all alert() calls in JournalPage with inline feedback banners.",
    "Fixed /Register → /register route casing mismatch in routes.jsx.",
    "Tested the full login → register → dashboard flow on mobile.",
]

CHALLENGES_POOL = [
    "JWT token expiry handling took longer than expected — interceptor edge case.",
    "The sleepHelper diff calculation was wrong for overnight times — fixed by adding 24h.",
    "Tailwind v4 class names differ slightly from v3 — had to adjust a few utilities.",
    "The workoutApi was reading wrong field names from the backend response.",
    "SQLite doesn't support ALTER COLUMN — had to recreate migration from scratch.",
    "CORS policy blocked the mobile browser request — needed to set origins correctly.",
    "Phase calculation was off by one week — was using days instead of days // 7.",
    "The food recommendations 404 when no active plan — needed a friendlier error.",
    "Calorie preview in the food modal was computing NaN when fields were empty.",
    "Nothing major today — smooth session.",
    "Took a while to understand the snapshot pattern for FoodLogItem nutrition.",
    "The FoodPage was reading data.logs instead of data.meals — classic key mismatch.",
    "Figuring out workoutDayId not being exposed in the API transform took debugging.",
    "REST day detection logic needed careful handling for Saturday/Sunday.",
]

LEARNINGS_POOL = [
    "Lazy initialization pattern in Flask — db/jwt created without app, attached later.",
    "SQLAlchemy flush() gets you an ID without committing the transaction.",
    "MET formula: calories = MET × weight_kg × duration_hours. Simple and effective.",
    "Mifflin-St Jeor equation for BMR — only valid for males, uses weight/height/age.",
    "Snapshot pattern for nutrition data: always store calculated values at log time.",
    "React state updates are async — using functional updater form prevents stale closures.",
    "JWT identity must be stored as a string, cast back to int on extraction.",
    "Tailwind v4 uses @theme directive instead of tailwind.config.js.",
    "SQLite UniqueConstraint can be declared in __table_args__ as a tuple.",
    "Flask Blueprints allow modular route organization without tight coupling.",
    "The difference between db.session.flush() and db.session.commit() — very important.",
    "Using ilike() for case-insensitive search in SQLAlchemy — much simpler than expected.",
    "On overnight sleep: if to_time < from_time, add 24 hours to the diff.",
    "NavLink's `end` prop prevents the Home link staying active on sub-routes.",
]

MOODS = ["great", "good", "good", "okay", "great", "good", "okay", "great", "good", "great", "good", "great", "okay", "good"]


def _seed_note_day(user, current_date, day_offset, counts):
    note = DailyNote(
        user_id       = user.id,
        date          = current_date,
        work_done     = WORK_DONE_POOL[day_offset % len(WORK_DONE_POOL)],
        challenges    = CHALLENGES_POOL[day_offset % len(CHALLENGES_POOL)],
        new_learnings = LEARNINGS_POOL[day_offset % len(LEARNINGS_POOL)],
        mood          = MOODS[day_offset % len(MOODS)],
    )
    db.session.add(note)
    counts["notes"] += 1


# ── Workout ───────────────────────────────────────────────────────────────────

def _seed_workout_day(user, current_date, workout_day, phase, counts):
    wl = WorkoutLog(
        user_id          = user.id,
        workout_day_id   = workout_day.id,
        date             = current_date,
        workout_type     = workout_day.workout_type,
        duration_minutes = random.choice([55, 60, 65, 70]),
        notes            = random.choice([
            "Good session, energy was high.",
            "Felt strong today.",
            "Tough but completed all sets.",
            "Slightly tired — still hit all targets.",
            "Best session this week.",
            None,
        ]),
    )
    db.session.add(wl)
    db.session.flush()

    for exercise in workout_day.exercises:
        # Pick phase-correct targets
        if phase == 1:
            t_sets  = exercise.p1_sets
            t_reps  = exercise.p1_reps
            t_weight = exercise.p1_weight_kg
        else:
            t_sets  = exercise.p2_sets
            t_reps  = exercise.p2_reps
            t_weight = exercise.p2_weight_kg

        # Actual weight: target ± small variance for realism
        if t_weight and t_weight > 0:
            variance    = random.choice([-2.5, 0, 0, 0, 2.5])
            actual_weight = max(0, t_weight + variance)
        else:
            actual_weight = t_weight

        # Actual reps: spread across sets slightly below/at target
        if t_sets and t_reps:
            # Parse the first number from strings like "12-15" or "12"
            try:
                base_reps = int(str(t_reps).split("-")[0].split(" ")[0])
            except (ValueError, IndexError):
                base_reps = 12
            actual_reps_list = [
                str(max(8, base_reps + random.randint(-1, 1)))
                for _ in range(t_sets)
            ]
            actual_reps_str = ",".join(actual_reps_list)
        else:
            actual_reps_str = t_reps

        sl = SetLog(
            workout_log_id = wl.id,
            exercise_id    = exercise.id,
            target_sets    = t_sets,
            target_reps    = t_reps,
            target_weight  = t_weight,
            actual_sets    = t_sets,
            actual_reps    = actual_reps_str,
            actual_weight  = actual_weight,
            notes          = None,
        )
        db.session.add(sl)

    counts["workout"] += 1
