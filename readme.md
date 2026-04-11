# 🏋️ FitOS — Personal Fitness Operating System
## Complete Project Documentation


---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [Folder Structure](#4-folder-structure)
5. [Database Schema](#5-database-schema)
6. [API Endpoints](#6-api-endpoints)
7. [Key Concepts Explained](#7-key-concepts-explained)
8. [Setup & Running](#8-setup--running)
9. [Seeding Data](#9-seeding-data)
10. [Plan System](#10-plan-system)
11. [Calorie Engine](#11-calorie-engine)
12. [Future Roadmap](#12-future-roadmap)

---

## 1. Project Overview

FitOS is a personal fitness tracking PWA (Progressive Web App) built
specifically around a 4-month body transformation plan. It is NOT a
generic fitness app — it knows YOUR plan, YOUR exercises, YOUR target
weights, and tracks your actual performance against expected performance
every single day.

### What it tracks:
| Module       | What it does                                                  |
|-------------|---------------------------------------------------------------|
| Workout      | Shows today's exercises with target sets/reps/weight. You log actuals. |
| Food         | Log meals by time. Auto-calculates nutrition from food database. |
| Water        | Track each water intake with time.                            |
| Cardio       | Log walk/jog/run/cricket. Auto-calculates calories burned.    |
| Sleep        | Track main sleep + lunch nap separately.                      |
| Work/Study   | Daily journal — work done, challenges, learnings, mood.       |
| Progress     | Weekly weight log, charts, phase tracking.                    |
| Plan         | Active plan dashboard. Switch plans when goals change.        |

### The Calorie Equation (shown on dashboard daily):
```
Maintenance Calories (TDEE)    2,932 kcal
- Calories from Food         - 1,200 kcal
+ Calories burned (cardio)   +   408 kcal
─────────────────────────────────────────
Net Balance                    1,324 kcal under → ON TRACK 🔥
```

---

## 2. Tech Stack

### Backend
| Tool              | Purpose                              | Version  |
|------------------|--------------------------------------|----------|
| Python           | Programming language                 | 3.12+    |
| Flask            | Web framework                        | 3.x      |
| Flask-SQLAlchemy | ORM — Python ↔ Database             | 3.x      |
| Flask-Migrate    | Database migrations (Alembic)        | 4.x      |
| Flask-JWT-Extended | Authentication tokens              | 4.x      |
| Flask-CORS       | Allow React frontend to call API     | 4.x      |
| SQLite           | Database (dev) → PostgreSQL (prod)   | -        |

### Frontend (coming)
| Tool       | Purpose                        |
|-----------|--------------------------------|
| React     | UI framework                   |
| Vite      | Build tool (fast dev server)   |
| Axios     | HTTP requests to Flask API     |
| Recharts  | Progress charts                |
| TailwindCSS | Styling                      |

---

## 3. Architecture

```
┌─────────────────────────────────────────────────────┐
│                   iPhone (PWA)                       │
│                React Frontend                        │
│         "Add to Home Screen" via Safari              │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP Requests (JSON)
                       │ Authorization: Bearer <jwt_token>
┌──────────────────────▼──────────────────────────────┐
│                Flask REST API                        │
│                                                      │
│  /api/auth      /api/workout    /api/food            │
│  /api/water     /api/cardio     /api/sleep           │
│  /api/notes     /api/plan       /api/progress        │
└──────────────────────┬──────────────────────────────┘
                       │ SQLAlchemy ORM
┌──────────────────────▼──────────────────────────────┐
│               SQLite Database                        │
│              (fitness.db file)                       │
└─────────────────────────────────────────────────────┘
```

### Request Flow (example: logging a meal)
```
1. User taps "Add Food" in React
2. React sends: POST /api/food/log
   Headers: { Authorization: Bearer eyJ... }
   Body:    { meal_number: 1, food_item_id: 3, grams: 150 }

3. Flask receives request
4. JWT middleware validates the token → extracts user_id
5. food/routes.py → calls food/control.py
6. control.py → calls helpers/calorie_helper.py to calculate nutrition
7. Saves FoodLogItem to database
8. Returns JSON response to React

9. React updates the UI with new calorie total
```

---

## 4. Folder Structure

```
fitness/
│
├── app.py                    # App factory — creates Flask app, registers blueprints
├── config.py                 # Configuration (DB URI, secret key, etc.)
├── extensions.py             # db, migrate, jwt — initialized here, used everywhere
├── models.py                 # ALL database table definitions
│
├── modules/                  # Feature modules — each has routes + control
│   ├── auth/
│   │   ├── __init__.py
│   │   ├── routes.py         # POST /register, POST /login
│   │   └── control.py        # Business logic for auth
│   ├── workout/
│   │   ├── __init__.py
│   │   ├── routes.py         # GET /today, POST /log
│   │   └── control.py
│   ├── food/
│   │   ├── __init__.py
│   │   ├── routes.py         # GET /search, POST /log, GET /today
│   │   └── control.py
│   ├── water/
│   │   ├── __init__.py
│   │   ├── routes.py         # POST /log, GET /today
│   │   └── control.py
│   ├── cardio/
│   │   ├── __init__.py
│   │   ├── routes.py         # POST /log, GET /today
│   │   └── control.py
│   ├── sleep/
│   │   ├── __init__.py
│   │   ├── routes.py         # POST /log, GET /today
│   │   └── control.py
│   ├── notes/
│   │   ├── __init__.py
│   │   ├── routes.py         # POST /save, GET /today, GET /history
│   │   └── control.py
│   ├── plan/
│   │   ├── __init__.py
│   │   ├── routes.py         # GET /active, GET /all, POST /switch
│   │   └── control.py
│   └── progress/
│       ├── __init__.py
│       ├── routes.py         # POST /weight, GET /history, GET /dashboard
│       └── control.py
│
├── helpers/                  # Reusable utility functions
│   ├── __init__.py
│   ├── calorie_helper.py     # calculate_nutrition(), units_to_grams()
│   ├── sleep_helper.py       # calculate_sleep_hours()
│   ├── cardio_helper.py      # calculate_calories_burned() using MET
│   └── tdee_helper.py        # calculate_bmr(), calculate_tdee()
│
├── seeders/                  # Initial data population
│   ├── __init__.py
│   ├── food_seeder.py        # Seeds 55+ food items with nutrition per 100g
│   └── plan_seeder.py        # Seeds 4-month plan with all exercises/targets
│
├── migrations/               # Auto-generated by Flask-Migrate (don't edit)
│   └── versions/
│
├── instance/
│   └── fitness.db            # SQLite database file (auto-created)
│
└── venv/                     # Virtual environment (don't commit to git)
```

---

## 5. Database Schema

### Complete Entity Relationship:

```
User ──────────────── UserDetails          (1:1)
User ──────────────── UserPlan             (1:many)
User ──────────────── WeightLog            (1:many)
User ──────────────── WorkoutLog           (1:many)
User ──────────────── FoodLog              (1:many)
User ──────────────── WaterLog             (1:many)
User ──────────────── CardioLog            (1:many)
User ──────────────── SleepLog             (1:many)
User ──────────────── DailyNote            (1:many)

Plan ──────────────── WorkoutDay           (1:many)
Plan ──────────────── FoodRecommendation   (1:many)
Plan ──────────────── UserPlan             (1:many)

WorkoutDay ─────────── Exercise            (1:many)
WorkoutLog ─────────── SetLog              (1:many)
Exercise ───────────── SetLog              (1:many)

FoodLog ────────────── FoodLogItem         (1:many)
FoodItem ───────────── FoodLogItem         (1:many)
FoodItem ───────────── FoodRecommendation  (1:many)
```

### Table Descriptions:

#### `user`
Main user account. Username + hashed password only.

#### `user_details`
Extended profile. Height, weight, target weight, activity level, TDEE.
`current_weight` updates every Monday weigh-in.
`tdee` recalculates automatically when weight changes.

#### `plan`
A fitness plan template. Currently: "4 Month Cut — Sleeper Build".
Has duration, goal, and links to workout days + food recommendations.

#### `user_plan`
Links a user to a plan with a start_date.
`is_active = True` means this is the current plan.
When plan changes → old plan set to False, new plan inserted.

#### `workout_day`
One row per day of week per plan.
`day_of_week`: 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun

#### `exercise`
One exercise within a workout day.
Stores Phase 1 AND Phase 2 targets separately.
Phase is determined by: weeks elapsed since plan start_date.
- Weeks 1-2 → Phase 1 targets
- Weeks 3+ → Phase 2 targets

#### `food_item`
Master food database. All nutrition stored per 100g.
`has_unit=True` means food can be logged by unit (e.g. "3 eggs").
`grams_per_unit` converts units → grams for calculation.

#### `food_log`
One meal logging session (Meal 1 or Meal 2) per day.
Contains multiple `food_log_item` entries.

#### `food_log_item`
One food entry within a meal.
Nutrition is SNAPSHOTTED at log time — changing food_item later
won't affect old logs. (Snapshot pattern.)

#### `workout_log`
A completed gym session. Links to workout_day for that day.

#### `set_log`
Per-exercise log within a workout session.
Stores both target (copied from exercise) and actual performance.

#### `water_log`
Each glass/bottle of water with time.

#### `cardio_log`
Walk/jog/run/cricket session. Calories burned calculated via MET formula.

#### `sleep_log`
Sleep entry. `sleep_type`: "main" or "nap".
`duration_hours` calculated by sleep_helper and stored.

#### `daily_note`
One journal entry per day per user. Unique constraint on (user_id, date).

#### `weight_log`
Weekly Monday weigh-in. week_number 1-16.

---

## 6. API Endpoints

### Auth
```
POST   /api/auth/register     Create account
POST   /api/auth/login        Login → returns JWT token
GET    /api/auth/me           Get current user profile
PUT    /api/auth/me           Update profile (weight, height etc)
```

### Plan
```
GET    /api/plan/active       Get current active plan + today's workout
GET    /api/plan/all          List all available plans
POST   /api/plan/switch       Switch to a different plan
```

### Workout
```
GET    /api/workout/today     Today's exercises with phase-aware targets
POST   /api/workout/log       Log a completed workout session
GET    /api/workout/history   Past workout logs
GET    /api/workout/:date     Workout log for specific date
```

### Food
```
GET    /api/food/search?q=egg     Search food items (autocomplete)
GET    /api/food/categories       List all categories
GET    /api/food/recommend        Today's recommended foods from active plan
POST   /api/food/log              Log a meal entry
GET    /api/food/today            Today's food logs + totals
DELETE /api/food/item/:id         Delete a food log item
```

### Water
```
POST   /api/water/log         Log water intake
GET    /api/water/today       Today's water total + entries
```

### Cardio
```
POST   /api/cardio/log        Log cardio session
GET    /api/cardio/today      Today's cardio + calories burned
GET    /api/cardio/history    Past cardio logs
```

### Sleep
```
POST   /api/sleep/log         Log sleep (main or nap)
GET    /api/sleep/today       Today's sleep entries + total hours
GET    /api/sleep/history     Past sleep logs
```

### Notes
```
POST   /api/notes/save        Save/update today's journal entry
GET    /api/notes/today       Today's note
GET    /api/notes/history     Past notes (paginated)
```

### Progress
```
POST   /api/progress/weight       Log Monday weight
GET    /api/progress/history      Weight log history + chart data
GET    /api/progress/dashboard    Full day summary (calories in/out, water, sleep)
```

---

## 7. Key Concepts Explained

### JWT Authentication
```
How it works:
1. User logs in → server verifies password → creates a signed token
2. Token contains: { user_id: 1, exp: timestamp }
3. Token is signed with SECRET_KEY — cannot be faked
4. Every protected request must include:
   Header: Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
5. Flask-JWT-Extended validates token on every request automatically
6. @jwt_required() decorator protects any route

Why not sessions/cookies?
→ PWA + mobile apps work better with tokens
→ Tokens are stateless — server doesn't store anything
→ Works across domains (React on port 3000, Flask on 5000)
```

### Flask Blueprints
```
Why we use them:
→ Split code into modules (auth, food, workout...)
→ Each module registers its own routes
→ app.py just assembles them all

Example:
  food_bp = Blueprint('food', __name__)
  @food_bp.route('/log', methods=['POST'])
  def log_food(): ...

  # In app.py:
  app.register_blueprint(food_bp, url_prefix='/api/food')
  # → creates route: POST /api/food/log
```

### SQLAlchemy ORM
```
ORM = Object Relational Mapper
→ Write Python classes instead of SQL
→ SQLAlchemy converts to SQL automatically

Example:
  # Instead of: SELECT * FROM food_item WHERE name LIKE '%egg%'
  FoodItem.query.filter(FoodItem.name.ilike('%egg%')).all()

  # Instead of: INSERT INTO water_log (user_id, amount_ml) VALUES (1, 500)
  log = WaterLog(user_id=1, amount_ml=500)
  db.session.add(log)
  db.session.commit()
```

### Flask-Migrate (Alembic)
```
Why:
→ Database schema changes need to be tracked
→ Like git for your database structure

Workflow:
  1. Change models.py (add/remove column)
  2. flask db migrate -m "description"   → creates migration file
  3. flask db upgrade                    → applies changes to DB

Never edit migration files manually unless you know what you're doing.
```

### Snapshot Pattern (FoodLogItem)
```
Problem: What if you log 3 eggs today, then tomorrow someone changes
         the calorie value of eggs in the food database?
         Your old log would show wrong calories.

Solution: When logging food, COPY the nutrition values into the log entry.
          food_log_item.calories = calculated value at time of logging
          food_log_item.protein  = calculated value at time of logging

Now old logs never change regardless of food database updates.
```

### Phase-Aware Exercise Targets
```
When user opens the workout screen:
1. Find their UserPlan (start_date)
2. Calculate weeks_elapsed = (today - start_date).days // 7
3. If weeks_elapsed <= 2 → show Phase 1 targets
4. If weeks_elapsed > 2  → show Phase 2 targets

This happens automatically — no manual switching needed.
```

### MET Formula (Cardio Calories)
```
MET = Metabolic Equivalent of Task
    = how many times harder than sitting

Formula:
  calories_burned = MET × weight_kg × duration_hours

MET values:
  Walking  → 3.5
  Jogging  → 7.0
  Running  → 9.8
  Cricket  → 4.8

Example: 1 hour cricket at 85kg
  = 4.8 × 85 × 1.0 = 408 kcal
```

### TDEE Calculation
```
Step 1: BMR (Basal Metabolic Rate) — calories to stay alive doing nothing
  BMR = 10×weight + 6.25×height - 5×age + 5   (Mifflin-St Jeor, male)

Step 2: TDEE = BMR × activity_multiplier
  sedentary   → × 1.2
  light       → × 1.375
  moderate    → × 1.55   ← Ashwin (desk job + gym + cricket)
  active      → × 1.725
  very_active → × 1.9

Updates automatically every Monday when new weight is logged.
```

---

## 8. Setup & Running

### First Time Setup
```bash
# 1. Navigate to project
cd ~/Desktop/work/fitness

# 2. Activate virtual environment
source venv/bin/activate

# 3. Install dependencies
pip install flask flask-sqlalchemy flask-migrate flask-jwt-extended flask-cors

# 4. Set Flask app (do this once, or add to .bashrc)
export FLASK_APP=app.py
export FLASK_ENV=development

# 5. Initialize database
flask db init        # only first time — creates migrations/ folder
flask db migrate -m "initial tables"
flask db upgrade

# 6. Seed data
flask seed           # seeds foods + plan

# 7. Run server
flask run
# or
python app.py
```

### Every Day (development)
```bash
cd ~/Desktop/work/fitness
source venv/bin/activate
python app.py
# Server runs at http://localhost:5000
```

### After changing models.py
```bash
flask db migrate -m "describe what you changed"
flask db upgrade
```

---

## 9. Seeding Data

### What gets seeded:

#### food_seeder.py
Seeds 55+ food items across 11 categories:
- Eggs (whole, white, yolk)
- Fish (generic + 8 specific Kerala fish)
- Chicken (breast, thigh, generic)
- Dairy (curd, paneer, milk, whey)
- Legumes (soy chunks, moong, chana, toor, rajma)
- Grains (rice, roti, oats, bread)
- Nuts (peanuts, almonds, peanut butter)
- Fruits (banana, apple, mango, watermelon)
- Vegetables (cucumber, tomato, spinach, onion, sabzi)
- Oils (coconut, olive)
- Drinks (black coffee, green tea, milk tea)
- Alcohol (whiskey, vodka, beer, rum)

#### plan_seeder.py
Seeds "4 Month Cut — Sleeper Build" plan:
- 5 workout days (Mon-Fri)
- 2 rest days (Sat-Sun)
- 37 exercises total
- Phase 1 and Phase 2 targets for each exercise
- 14 food recommendations linked to the plan

### Re-seeding (if you need to reset):
```bash
# Delete the database and start fresh
rm instance/fitness.db
flask db upgrade
flask seed
```

---

## 10. Plan System

### How the active plan is determined:
```python
# Find user's active plan
user_plan = UserPlan.query.filter_by(
    user_id=current_user_id,
    is_active=True
).first()

# Get this week's workout day
today_weekday = datetime.today().weekday()  # 0=Monday
workout_day = WorkoutDay.query.filter_by(
    plan_id=user_plan.plan_id,
    day_of_week=today_weekday
).first()

# Determine phase
weeks_elapsed = (date.today() - user_plan.start_date).days // 7
is_phase_1 = weeks_elapsed < 2
```

### Switching plans:
```python
# 1. Set current plan to inactive
current.is_active = False

# 2. Create new user_plan entry
new_plan = UserPlan(
    user_id=user_id,
    plan_id=new_plan_id,
    start_date=date.today(),
    is_active=True
)
```

---

## 11. Calorie Engine

### Daily Dashboard Calculation:
```python
def get_daily_summary(user_id, date):
    # 1. Get TDEE from user details
    tdee = user.details.tdee

    # 2. Sum all food calories for the day
    food_logs = FoodLog.query.filter_by(user_id=user_id, date=date).all()
    calories_in = sum(log.total_calories() for log in food_logs)

    # 3. Sum all cardio calories for the day
    cardio_logs = CardioLog.query.filter_by(user_id=user_id, date=date).all()
    calories_burned = sum(c.calories_burned or 0 for c in cardio_logs)

    # 4. Net balance
    net = tdee - calories_in + calories_burned

    return {
        "tdee": tdee,                         # 2,932
        "calories_in": calories_in,           # 1,200
        "calories_burned": calories_burned,   # 408
        "net_balance": net,                   # 2,140 under maintenance
        "status": "on_track" if net > 0 else "over_target"
    }
```

---

## 12. Future Roadmap

### Phase 1 (Current — Backend)
- [x] Models designed
- [x] Food database seeded
- [x] Plan seeded with all exercises
- [ ] Auth routes (register/login)
- [ ] Workout logging routes
- [ ] Food logging routes
- [ ] Water, cardio, sleep, notes routes
- [ ] Progress/dashboard route

### Phase 2 (React Frontend)
- [ ] Project setup (Vite + React)
- [ ] Auth screens (login/register)
- [ ] Dashboard screen (calorie equation)
- [ ] Workout screen (today's exercises)
- [ ] Food logging screen
- [ ] Water tracker
- [ ] Sleep tracker
- [ ] Work journal
- [ ] Progress charts

### Phase 3 (PWA + Polish)
- [ ] manifest.json (makes it installable on iPhone)
- [ ] Service worker (offline support)
- [ ] Push notifications (workout reminder at 6:30 AM)
- [ ] Deploy backend (Render.com — free)
- [ ] Deploy frontend (Netlify — free)

### Phase 4 (After 4 months)
- [ ] New plan creation flow
- [ ] Plan comparison
- [ ] Body measurement tracking (chest, waist, arms)
- [ ] Progress photo upload + gallery

---

*Built by Ashwin · Stack: Flask + React · Goal: 85kg → 70kg in 16 weeks*