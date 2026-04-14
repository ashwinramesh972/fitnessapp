from extensions import db
from datetime import date


# ════════════════════════════════════════════════════════════════════
# USER
# ════════════════════════════════════════════════════════════════════

class User(db.Model):
    __tablename__ = 'user'

    id       = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)

    # Phase 2: refresh token support
    refresh_token         = db.Column(db.String(512), nullable=True)
    refresh_token_expires = db.Column(db.DateTime, nullable=True)

    # Relationships
    details      = db.relationship("UserDetails",  backref="user", uselist=False)
    user_plans   = db.relationship("UserPlan",     backref="user", lazy=True)
    weight_logs  = db.relationship("WeightLog",    backref="user", lazy=True)
    workout_logs = db.relationship("WorkoutLog",   backref="user", lazy=True)
    food_logs    = db.relationship("FoodLog",      backref="user", lazy=True)
    water_logs   = db.relationship("WaterLog",     backref="user", lazy=True)
    cardio_logs  = db.relationship("CardioLog",    backref="user", lazy=True)
    sleep_logs   = db.relationship("SleepLog",     backref="user", lazy=True)
    daily_notes  = db.relationship("DailyNote",    backref="user", lazy=True)
    body_measurements = db.relationship("BodyMeasurement", backref="user", lazy=True)


class UserDetails(db.Model):
    __tablename__ = 'user_details'

    id      = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, unique=True)

    first_name   = db.Column(db.String(100), nullable=False)
    last_name    = db.Column(db.String(100), nullable=False)
    middle_name  = db.Column(db.String(100), nullable=True)

    email        = db.Column(db.String(120), unique=True, nullable=False)
    dob          = db.Column(db.Date, nullable=True)
    age          = db.Column(db.Integer, nullable=True)

    height       = db.Column(db.Float, nullable=True)   # cm
    start_weight = db.Column(db.Float, nullable=True)   # kg
    current_weight = db.Column(db.Float, nullable=True) # kg
    target_weight  = db.Column(db.Float, nullable=True) # kg

    activity_level = db.Column(db.String(20), default='moderate', nullable=False)

    bmr  = db.Column(db.Float, nullable=True)
    tdee = db.Column(db.Float, nullable=True)

    # Phase 2: calorie deficit target
    calorie_target = db.Column(db.Float, nullable=True)  # user-set daily calorie goal

    # Phase 2: water goal (ml) — default 3000
    water_goal_ml = db.Column(db.Integer, default=3000, nullable=False)


# ════════════════════════════════════════════════════════════════════
# PLAN SYSTEM
# ════════════════════════════════════════════════════════════════════

class Plan(db.Model):
    __tablename__ = 'plan'

    id             = db.Column(db.Integer, primary_key=True)
    name           = db.Column(db.String(150), nullable=False)
    description    = db.Column(db.Text, nullable=True)
    duration_weeks = db.Column(db.Integer, nullable=False)
    goal           = db.Column(db.String(100), nullable=True)
    is_active      = db.Column(db.Boolean, default=True)

    workout_days         = db.relationship("WorkoutDay",         backref="plan", lazy=True)
    food_recommendations = db.relationship("FoodRecommendation", backref="plan", lazy=True)
    user_plans           = db.relationship("UserPlan",           backref="plan", lazy=True)


class UserPlan(db.Model):
    __tablename__ = 'user_plan'

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    plan_id    = db.Column(db.Integer, db.ForeignKey('plan.id'), nullable=False)
    start_date = db.Column(db.Date, nullable=False, default=date.today)
    is_active  = db.Column(db.Boolean, default=True)


class WorkoutDay(db.Model):
    __tablename__ = 'workout_day'

    id           = db.Column(db.Integer, primary_key=True)
    plan_id      = db.Column(db.Integer, db.ForeignKey('plan.id'), nullable=False)
    day_of_week  = db.Column(db.Integer, nullable=False)
    workout_type = db.Column(db.String(100), nullable=False)
    focus        = db.Column(db.String(200), nullable=True)
    is_rest_day  = db.Column(db.Boolean, default=False)

    exercises    = db.relationship("Exercise", backref="workout_day",
                                   lazy=True, order_by="Exercise.order_index")


class Exercise(db.Model):
    __tablename__ = 'exercise'

    id              = db.Column(db.Integer, primary_key=True)
    workout_day_id  = db.Column(db.Integer, db.ForeignKey('workout_day.id'), nullable=False)
    name            = db.Column(db.String(150), nullable=False)
    order_index     = db.Column(db.Integer, nullable=False)

    p1_sets         = db.Column(db.Integer, nullable=True)
    p1_reps         = db.Column(db.String(20), nullable=True)
    p1_weight_kg    = db.Column(db.Float, nullable=True)
    p1_rest_seconds = db.Column(db.Integer, nullable=True)

    p2_sets         = db.Column(db.Integer, nullable=True)
    p2_reps         = db.Column(db.String(20), nullable=True)
    p2_weight_kg    = db.Column(db.Float, nullable=True)
    p2_rest_seconds = db.Column(db.Integer, nullable=True)

    notes           = db.Column(db.String(255), nullable=True)

    set_logs        = db.relationship("SetLog", backref="exercise", lazy=True)


class FoodRecommendation(db.Model):
    __tablename__ = 'food_recommendation'

    id           = db.Column(db.Integer, primary_key=True)
    plan_id      = db.Column(db.Integer, db.ForeignKey('plan.id'), nullable=False)
    food_item_id = db.Column(db.Integer, db.ForeignKey('food_item.id'), nullable=False)
    meal_number  = db.Column(db.Integer, nullable=False)
    notes        = db.Column(db.String(255), nullable=True)

    food_item    = db.relationship("FoodItem", backref="recommendations")


# ════════════════════════════════════════════════════════════════════
# FOOD SYSTEM
# ════════════════════════════════════════════════════════════════════

class FoodItem(db.Model):
    __tablename__ = 'food_item'

    id       = db.Column(db.Integer, primary_key=True)
    name     = db.Column(db.String(150), nullable=False)
    category = db.Column(db.String(50), nullable=True)

    calories_per_100g = db.Column(db.Float, nullable=False)
    protein_per_100g  = db.Column(db.Float, nullable=True)
    carbs_per_100g    = db.Column(db.Float, nullable=True)
    fat_per_100g      = db.Column(db.Float, nullable=True)

    has_unit       = db.Column(db.Boolean, default=False)
    unit_label     = db.Column(db.String(50), nullable=True)
    grams_per_unit = db.Column(db.Float, nullable=True)

    is_custom = db.Column(db.Boolean, default=False)

    # Phase 2: custom food scoped to user
    created_by_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)


class FoodLog(db.Model):
    __tablename__ = 'food_log'

    id          = db.Column(db.Integer, primary_key=True)
    user_id     = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    date        = db.Column(db.Date, nullable=False, default=date.today)

    # Phase 2: meal_number 1-5, meal_label for custom names
    meal_number = db.Column(db.Integer, nullable=False)
    meal_label  = db.Column(db.String(50), nullable=True)  # "Pre-workout", "Snack" etc
    logged_at   = db.Column(db.Time, nullable=True)

    items       = db.relationship("FoodLogItem", backref="food_log",
                                   lazy=True, cascade="all, delete-orphan")

    def total_calories(self):
        return round(sum(i.calories for i in self.items), 1)

    def total_protein(self):
        return round(sum(i.protein or 0 for i in self.items), 1)

    def total_carbs(self):
        return round(sum(i.carbs or 0 for i in self.items), 1)

    def total_fat(self):
        return round(sum(i.fat or 0 for i in self.items), 1)


class FoodLogItem(db.Model):
    __tablename__ = 'food_log_item'

    id           = db.Column(db.Integer, primary_key=True)
    food_log_id  = db.Column(db.Integer, db.ForeignKey('food_log.id'), nullable=False)
    food_item_id = db.Column(db.Integer, db.ForeignKey('food_item.id'), nullable=True)

    food_name    = db.Column(db.String(150), nullable=False)
    grams        = db.Column(db.Float, nullable=False)

    calories     = db.Column(db.Float, nullable=False)
    protein      = db.Column(db.Float, nullable=True)
    carbs        = db.Column(db.Float, nullable=True)
    fat          = db.Column(db.Float, nullable=True)

    food_item    = db.relationship("FoodItem", backref="log_items")


# ════════════════════════════════════════════════════════════════════
# WORKOUT LOGS — Phase 2: per-set rows
# ════════════════════════════════════════════════════════════════════

class WorkoutLog(db.Model):
    __tablename__ = 'workout_log'

    id             = db.Column(db.Integer, primary_key=True)
    user_id        = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    workout_day_id = db.Column(db.Integer, db.ForeignKey('workout_day.id'), nullable=True)

    date           = db.Column(db.Date, nullable=False, default=date.today)
    workout_type   = db.Column(db.String(100), nullable=True)
    duration_minutes = db.Column(db.Integer, nullable=True)
    notes          = db.Column(db.Text, nullable=True)

    # Phase 2: free workout (no plan)
    is_free_workout = db.Column(db.Boolean, default=False)

    set_logs       = db.relationship("SetLog", backref="workout_log",
                                      lazy=True, cascade="all, delete-orphan")
    workout_day    = db.relationship("WorkoutDay", backref="workout_logs")


class SetLog(db.Model):
    """
    Phase 2: One row per SET (not per exercise).
    set_number: 1, 2, 3, 4 within an exercise.
    """
    __tablename__ = 'set_log'

    id              = db.Column(db.Integer, primary_key=True)
    workout_log_id  = db.Column(db.Integer, db.ForeignKey('workout_log.id'), nullable=False)
    exercise_id     = db.Column(db.Integer, db.ForeignKey('exercise.id'), nullable=True)

    # Phase 2: free workout exercise name (when no exercise_id)
    exercise_name   = db.Column(db.String(150), nullable=True)

    # Phase 2: per-set tracking
    set_number      = db.Column(db.Integer, nullable=False, default=1)
    is_completed    = db.Column(db.Boolean, default=False)

    target_sets     = db.Column(db.Integer, nullable=True)
    target_reps     = db.Column(db.String(20), nullable=True)
    target_weight   = db.Column(db.Float, nullable=True)

    actual_reps     = db.Column(db.Integer, nullable=True)   # Phase 2: integer per set
    actual_weight   = db.Column(db.Float, nullable=True)

    notes           = db.Column(db.String(255), nullable=True)


# ════════════════════════════════════════════════════════════════════
# WATER
# ════════════════════════════════════════════════════════════════════

class WaterLog(db.Model):
    __tablename__ = 'water_log'

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    date       = db.Column(db.Date, nullable=False, default=date.today)
    amount_ml  = db.Column(db.Integer, nullable=False)
    logged_at  = db.Column(db.Time, nullable=True)


# ════════════════════════════════════════════════════════════════════
# CARDIO
# ════════════════════════════════════════════════════════════════════

class CardioLog(db.Model):
    __tablename__ = 'cardio_log'

    id               = db.Column(db.Integer, primary_key=True)
    user_id          = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    date             = db.Column(db.Date, nullable=False, default=date.today)
    activity_type    = db.Column(db.String(50), nullable=False)
    duration_minutes = db.Column(db.Integer, nullable=False)
    distance_km      = db.Column(db.Float, nullable=True)
    calories_burned  = db.Column(db.Float, nullable=True)
    notes            = db.Column(db.String(255), nullable=True)


# ════════════════════════════════════════════════════════════════════
# SLEEP — Phase 2: smart tracking with sleep_started_at
# ════════════════════════════════════════════════════════════════════

class SleepLog(db.Model):
    __tablename__ = 'sleep_log'

    id             = db.Column(db.Integer, primary_key=True)
    user_id        = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    # Phase 2: wake_date is the authoritative date (date user woke up)
    date           = db.Column(db.Date, nullable=False)

    sleep_type     = db.Column(db.String(10), nullable=False, default='main')

    from_time      = db.Column(db.String(10), nullable=False)   # "22:00"
    to_time        = db.Column(db.String(10), nullable=False)   # "06:00"

    # Phase 2: actual timestamps for "tap to start/stop" flow
    sleep_started_at  = db.Column(db.DateTime, nullable=True)
    sleep_ended_at    = db.Column(db.DateTime, nullable=True)
    is_active_session = db.Column(db.Boolean, default=False)  # True = sleep in progress

    duration_hours = db.Column(db.Float, nullable=True)
    notes          = db.Column(db.String(255), nullable=True)


# ════════════════════════════════════════════════════════════════════
# DAILY NOTES — Phase 2: multi-type journal
# ════════════════════════════════════════════════════════════════════

class DailyNote(db.Model):
    """
    Phase 2: Supports multiple entries per day with different journal types.
    Unique constraint removed from (user_id, date) — now one per (user_id, date, journal_type).
    Mood check-in is a separate record with journal_type='mood'.
    """
    __tablename__ = 'daily_note'

    id            = db.Column(db.Integer, primary_key=True)
    user_id       = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    date          = db.Column(db.Date, nullable=False, default=date.today)

    # Phase 2: journal_type = 'workout' | 'food' | 'personal' | 'mood' | 'custom'
    journal_type  = db.Column(db.String(20), nullable=False, default='personal')
    # Phase 2: custom_label for user-named journal types
    custom_label  = db.Column(db.String(50), nullable=True)
    # Phase 2: title for each entry
    title         = db.Column(db.String(150), nullable=True)

    content       = db.Column(db.Text, nullable=True)        # Phase 2: single rich content field

    # Legacy fields — kept for backward compat with Phase 1 data
    work_done     = db.Column(db.Text, nullable=True)
    challenges    = db.Column(db.Text, nullable=True)
    new_learnings = db.Column(db.Text, nullable=True)
    mood          = db.Column(db.String(20), nullable=True)

    logged_at     = db.Column(db.Time, nullable=True)

    # Phase 2: link workout journal to a workout session
    linked_workout_log_id = db.Column(db.Integer, db.ForeignKey('workout_log.id'), nullable=True)


# ════════════════════════════════════════════════════════════════════
# WEIGHT LOG
# ════════════════════════════════════════════════════════════════════

class WeightLog(db.Model):
    __tablename__ = 'weight_log'

    id          = db.Column(db.Integer, primary_key=True)
    user_id     = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    week_number = db.Column(db.Integer, nullable=False)
    date        = db.Column(db.Date, nullable=False)
    weight      = db.Column(db.Float, nullable=False)
    notes       = db.Column(db.String(255), nullable=True)


# ════════════════════════════════════════════════════════════════════
# BODY MEASUREMENTS — Phase 2: new table
# ════════════════════════════════════════════════════════════════════

class BodyMeasurement(db.Model):
    """Monthly body measurements — chest, waist, hips, arms, thighs."""
    __tablename__ = 'body_measurement'

    id      = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    date    = db.Column(db.Date, nullable=False, default=date.today)

    chest_cm   = db.Column(db.Float, nullable=True)
    waist_cm   = db.Column(db.Float, nullable=True)
    hips_cm    = db.Column(db.Float, nullable=True)
    left_arm_cm  = db.Column(db.Float, nullable=True)
    right_arm_cm = db.Column(db.Float, nullable=True)
    left_thigh_cm  = db.Column(db.Float, nullable=True)
    right_thigh_cm = db.Column(db.Float, nullable=True)

    notes = db.Column(db.String(255), nullable=True)