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
    current_weight = db.Column(db.Float, nullable=True) # kg — updated every Monday
    target_weight  = db.Column(db.Float, nullable=True) # kg

    # Activity level for TDEE calculation
    # sedentary | light | moderate | active | very_active
    activity_level = db.Column(db.String(20), default='moderate', nullable=False)

    # Calculated fields (updated when weight changes)
    bmr  = db.Column(db.Float, nullable=True)  # Basal Metabolic Rate
    tdee = db.Column(db.Float, nullable=True)  # Total Daily Energy Expenditure


# ════════════════════════════════════════════════════════════════════
# PLAN SYSTEM
# ════════════════════════════════════════════════════════════════════

class Plan(db.Model):
    __tablename__ = 'plan'

    id             = db.Column(db.Integer, primary_key=True)
    name           = db.Column(db.String(150), nullable=False)   # "4 Month Cut"
    description    = db.Column(db.Text, nullable=True)
    duration_weeks = db.Column(db.Integer, nullable=False)       # 16
    goal           = db.Column(db.String(100), nullable=True)    # "Fat Loss" / "Muscle Gain"
    is_active      = db.Column(db.Boolean, default=True)

    # Relationships
    workout_days       = db.relationship("WorkoutDay",       backref="plan", lazy=True)
    food_recommendations = db.relationship("FoodRecommendation", backref="plan", lazy=True)
    user_plans         = db.relationship("UserPlan",         backref="plan", lazy=True)


class UserPlan(db.Model):
    """Links a user to a plan with start date — supports switching plans"""
    __tablename__ = 'user_plan'

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    plan_id    = db.Column(db.Integer, db.ForeignKey('plan.id'), nullable=False)
    start_date = db.Column(db.Date, nullable=False, default=date.today)
    is_active  = db.Column(db.Boolean, default=True)   # only one active at a time


class WorkoutDay(db.Model):
    """Defines what workout happens on each day of the week for a plan"""
    __tablename__ = 'workout_day'

    id           = db.Column(db.Integer, primary_key=True)
    plan_id      = db.Column(db.Integer, db.ForeignKey('plan.id'), nullable=False)

    # 0=Monday, 1=Tuesday, ... 5=Saturday, 6=Sunday
    day_of_week  = db.Column(db.Integer, nullable=False)
    workout_type = db.Column(db.String(100), nullable=False)  # "Push", "Pull", "Legs + Core"
    focus        = db.Column(db.String(200), nullable=True)   # "Chest · Shoulders · Triceps"
    is_rest_day  = db.Column(db.Boolean, default=False)

    exercises    = db.relationship("Exercise", backref="workout_day",
                                   lazy=True, order_by="Exercise.order_index")


class Exercise(db.Model):
    """An exercise within a workout day"""
    __tablename__ = 'exercise'

    id              = db.Column(db.Integer, primary_key=True)
    workout_day_id  = db.Column(db.Integer, db.ForeignKey('workout_day.id'), nullable=False)

    name            = db.Column(db.String(150), nullable=False)  # "Flat Barbell Bench Press"
    order_index     = db.Column(db.Integer, nullable=False)      # display order

    # Phase 1 targets (weeks 1-2)
    p1_sets         = db.Column(db.Integer, nullable=True)
    p1_reps         = db.Column(db.String(20), nullable=True)    # "12-15"
    p1_weight_kg    = db.Column(db.Float, nullable=True)         # 60.0
    p1_rest_seconds = db.Column(db.Integer, nullable=True)       # 75

    # Phase 2+ targets (weeks 3+)
    p2_sets         = db.Column(db.Integer, nullable=True)
    p2_reps         = db.Column(db.String(20), nullable=True)
    p2_weight_kg    = db.Column(db.Float, nullable=True)
    p2_rest_seconds = db.Column(db.Integer, nullable=True)

    notes           = db.Column(db.String(255), nullable=True)   # "Feel the stretch"

    set_logs        = db.relationship("SetLog", backref="exercise", lazy=True)


class FoodRecommendation(db.Model):
    """Foods recommended for a specific plan and meal number"""
    __tablename__ = 'food_recommendation'

    id           = db.Column(db.Integer, primary_key=True)
    plan_id      = db.Column(db.Integer, db.ForeignKey('plan.id'), nullable=False)
    food_item_id = db.Column(db.Integer, db.ForeignKey('food_item.id'), nullable=False)
    meal_number  = db.Column(db.Integer, nullable=False)    # 1 or 2
    notes        = db.Column(db.String(255), nullable=True) # "Max 30g dry"

    food_item    = db.relationship("FoodItem", backref="recommendations")


# ════════════════════════════════════════════════════════════════════
# FOOD SYSTEM
# ════════════════════════════════════════════════════════════════════

class FoodItem(db.Model):
    """Master food database — all nutrition per 100g"""
    __tablename__ = 'food_item'

    id       = db.Column(db.Integer, primary_key=True)
    name     = db.Column(db.String(150), nullable=False)
    category = db.Column(db.String(50), nullable=True)  # eggs/fish/dairy/grains...

    # All nutrition stored per 100g — single source of truth
    calories_per_100g = db.Column(db.Float, nullable=False)
    protein_per_100g  = db.Column(db.Float, nullable=True)
    carbs_per_100g    = db.Column(db.Float, nullable=True)
    fat_per_100g      = db.Column(db.Float, nullable=True)

    # Unit support — for foods that make sense as units (eggs, roti, banana)
    has_unit       = db.Column(db.Boolean, default=False)
    unit_label     = db.Column(db.String(50), nullable=True)  # "1 whole egg"
    grams_per_unit = db.Column(db.Float, nullable=True)       # 50g per egg

    is_custom = db.Column(db.Boolean, default=False)  # True = user added


class FoodLog(db.Model):
    """A single meal logging session"""
    __tablename__ = 'food_log'

    id          = db.Column(db.Integer, primary_key=True)
    user_id     = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    date        = db.Column(db.Date, nullable=False, default=date.today)
    meal_number = db.Column(db.Integer, nullable=False)  # 1 or 2
    logged_at   = db.Column(db.Time, nullable=True)      # time of logging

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
    """Individual food item within a meal log — snapshot of nutrition at time of logging"""
    __tablename__ = 'food_log_item'

    id           = db.Column(db.Integer, primary_key=True)
    food_log_id  = db.Column(db.Integer, db.ForeignKey('food_log.id'), nullable=False)
    food_item_id = db.Column(db.Integer, db.ForeignKey('food_item.id'), nullable=True)

    food_name    = db.Column(db.String(150), nullable=False)  # snapshot — stored at log time
    grams        = db.Column(db.Float, nullable=False)        # always stored in grams

    # Nutrition snapshot — calculated at log time, stored permanently
    calories     = db.Column(db.Float, nullable=False)
    protein      = db.Column(db.Float, nullable=True)
    carbs        = db.Column(db.Float, nullable=True)
    fat          = db.Column(db.Float, nullable=True)

    food_item    = db.relationship("FoodItem", backref="log_items")


# ════════════════════════════════════════════════════════════════════
# WORKOUT LOGS
# ════════════════════════════════════════════════════════════════════

class WorkoutLog(db.Model):
    """A completed workout session"""
    __tablename__ = 'workout_log'

    id             = db.Column(db.Integer, primary_key=True)
    user_id        = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    workout_day_id = db.Column(db.Integer, db.ForeignKey('workout_day.id'), nullable=True)

    date           = db.Column(db.Date, nullable=False, default=date.today)
    workout_type   = db.Column(db.String(100), nullable=True)  # "Push", "Pull" etc
    duration_minutes = db.Column(db.Integer, nullable=True)
    notes          = db.Column(db.Text, nullable=True)

    set_logs       = db.relationship("SetLog", backref="workout_log",
                                      lazy=True, cascade="all, delete-orphan")

    workout_day    = db.relationship("WorkoutDay", backref="workout_logs")


class SetLog(db.Model):
    """Actual vs target performance for each exercise in a workout"""
    __tablename__ = 'set_log'

    id              = db.Column(db.Integer, primary_key=True)
    workout_log_id  = db.Column(db.Integer, db.ForeignKey('workout_log.id'), nullable=False)
    exercise_id     = db.Column(db.Integer, db.ForeignKey('exercise.id'), nullable=False)

    # What was expected (copied from Exercise at log time)
    target_sets     = db.Column(db.Integer, nullable=True)
    target_reps     = db.Column(db.String(20), nullable=True)   # "12-15"
    target_weight   = db.Column(db.Float, nullable=True)        # kg

    # What was actually done
    actual_sets     = db.Column(db.Integer, nullable=True)
    actual_reps     = db.Column(db.String(20), nullable=True)   # "12" or "10,12,11,12"
    actual_weight   = db.Column(db.Float, nullable=True)        # kg

    notes           = db.Column(db.String(255), nullable=True)  # "felt strong today"


# ════════════════════════════════════════════════════════════════════
# WATER
# ════════════════════════════════════════════════════════════════════

class WaterLog(db.Model):
    """Each water intake entry throughout the day"""
    __tablename__ = 'water_log'

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    date       = db.Column(db.Date, nullable=False, default=date.today)
    amount_ml  = db.Column(db.Integer, nullable=False)   # 250, 500, 1000
    logged_at  = db.Column(db.Time, nullable=True)


# ════════════════════════════════════════════════════════════════════
# CARDIO
# ════════════════════════════════════════════════════════════════════

class CardioLog(db.Model):
    """Cardio / activity session — calories burned auto calculated"""
    __tablename__ = 'cardio_log'

    id               = db.Column(db.Integer, primary_key=True)
    user_id          = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    date             = db.Column(db.Date, nullable=False, default=date.today)

    # walk | jog | run | cricket | cycling | other
    activity_type    = db.Column(db.String(50), nullable=False)
    duration_minutes = db.Column(db.Integer, nullable=False)
    distance_km      = db.Column(db.Float, nullable=True)   # optional for cricket

    # Auto calculated using MET formula
    calories_burned  = db.Column(db.Float, nullable=True)

    notes            = db.Column(db.String(255), nullable=True)


# ════════════════════════════════════════════════════════════════════
# SLEEP
# ════════════════════════════════════════════════════════════════════

class SleepLog(db.Model):
    """Sleep tracking — supports multiple entries per day (main + nap)"""
    __tablename__ = 'sleep_log'

    id             = db.Column(db.Integer, primary_key=True)
    user_id        = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    date           = db.Column(db.Date, nullable=False)  # the date sleep belongs to

    # main | nap
    sleep_type     = db.Column(db.String(10), nullable=False, default='main')

    from_time      = db.Column(db.String(10), nullable=False)  # "22:00"
    to_time        = db.Column(db.String(10), nullable=False)  # "06:00"

    # Calculated by helper and stored
    duration_hours = db.Column(db.Float, nullable=True)

    notes          = db.Column(db.String(255), nullable=True)


# ════════════════════════════════════════════════════════════════════
# DAILY NOTES (Work / Study Tracker)
# ════════════════════════════════════════════════════════════════════

class DailyNote(db.Model):
    """Daily work and study journal — one entry per day"""
    __tablename__ = 'daily_note'

    id            = db.Column(db.Integer, primary_key=True)
    user_id       = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    date          = db.Column(db.Date, nullable=False, default=date.today)

    work_done     = db.Column(db.Text, nullable=True)      # what I worked on today
    challenges    = db.Column(db.Text, nullable=True)      # problems I faced
    new_learnings = db.Column(db.Text, nullable=True)      # new things I learned
    mood          = db.Column(db.String(20), nullable=True) # great/good/okay/bad

    # Unique — one note per user per day
    __table_args__ = (
        db.UniqueConstraint('user_id', 'date', name='uq_daily_note_user_date'),
    )


# ════════════════════════════════════════════════════════════════════
# WEIGHT LOG
# ════════════════════════════════════════════════════════════════════

class WeightLog(db.Model):
    """Weekly Monday weigh-in"""
    __tablename__ = 'weight_log'

    id          = db.Column(db.Integer, primary_key=True)
    user_id     = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    week_number = db.Column(db.Integer, nullable=False)   # 1 to 16
    date        = db.Column(db.Date, nullable=False)
    weight      = db.Column(db.Float, nullable=False)     # kg

    notes       = db.Column(db.String(255), nullable=True)