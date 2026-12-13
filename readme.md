# FitOS

A fitness-tracking PWA for workouts, nutrition, water, cardio, sleep and a daily journal, built around a training plan rather than a blank log.

**Live:** [fitnessapp-five-eta.vercel.app](https://fitnessapp-five-eta.vercel.app) · **Case study:** [ashwin-p.vercel.app/projects/fitos](https://ashwin-p.vercel.app/projects/fitos)

**Stack:** Flask · SQLAlchemy · PostgreSQL · Flask-JWT-Extended · React 19 · Vite · Tailwind CSS · Recharts

## What it does

| Area | What you can do |
|---|---|
| Workout | See today's exercises from your active plan with target sets, reps and weight, then log what you actually lifted |
| Food | Search a food database, log meals by grams, add custom foods; nutrition is calculated for you |
| Water, sleep, cardio | Quick logs from the dashboard; cardio calories are estimated with MET values |
| Journal | Daily notes: work done, challenges, learnings, mood |
| Progress & stats | Weight history and charts for nutrition, workouts, recovery and body |
| Dashboard | Daily calorie balance: maintenance (TDEE) − food + cardio |

## Architecture

```
React PWA (Vercel)  ──HTTPS + Bearer JWT──▶  Flask REST API (Render)  ──SQLAlchemy──▶  PostgreSQL (Neon)
```

- **9 Flask blueprints** under `/api`: auth, workout, food, water, cardio, sleep, notes, plan, progress. Each module keeps HTTP handling (`routes.py`) separate from business logic (`control.py`).
- **Auth:** short-lived access tokens and 30-day refresh tokens (Flask-JWT-Extended); the app refuses to start in production with a default secret.
- **Time zones:** the client sends `X-Timezone`, so "today" means the user's day, not the server's.
- **Calculations** live in `helpers/`: TDEE/BMR, MET-based cardio calories, sleep hours, nutrition per serving.
- **Migrations** with Flask-Migrate (Alembic); **tests** with pytest on in-memory SQLite.

## Project layout

```
Backend/
  app.py            app factory, blueprint registration, error handlers, CLI seed commands
  models.py         SQLAlchemy models
  modules/<area>/   routes.py + control.py per feature
  helpers/          calorie, cardio, sleep, TDEE and time helpers
  seeders/          food database, training plan, demo data
  tests/            pytest suite
Frontent/
  src/pages/        Dashboard, Workout, Food, Cardio, Journal, Progress, Stats, Auth
  src/api/          one API client per backend area (axios)
  src/context/      auth state and token refresh
```

## Run locally

**Backend** (Python 3.12+):

```bash
cd Backend
python -m venv .venv && source .venv/bin/activate    # .venv\Scripts\activate on Windows
pip install -r requirements.txt -r requirements-dev.txt
flask db upgrade          # uses SQLite unless DATABASE_URL is set
flask seed                # food database + training plan
flask seed-demo           # optional: a demo user with two weeks of data
flask run                 # http://localhost:5000
pytest
```

Environment variables: `DATABASE_URL` (PostgreSQL in production), `SECRET_KEY`, `JWT_SECRET_KEY`.

**Frontend:**

```bash
cd Frontent
npm install
echo "VITE_API_URL=http://localhost:5000" > .env
npm run dev               # http://localhost:5173
```

## Deployment

Frontend on Vercel, API on Render (`start.sh` runs migrations, then gunicorn), database on Neon Postgres.

---

Built by [Ashwin P](https://ashwin-p.vercel.app).
