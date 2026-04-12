from flask import Flask
from flask_cors import CORS
from config import Config
from extensions import db, migrate, jwt


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    import models

    from modules.auth.routes     import auth_bp
    from modules.workout.routes  import workout_bp
    from modules.food.routes     import food_bp
    from modules.water.routes    import water_bp
    from modules.cardio.routes   import cardio_bp
    from modules.sleep.routes    import sleep_bp
    from modules.notes.routes    import notes_bp
    from modules.plan.routes     import plan_bp
    from modules.progress.routes import progress_bp

    app.register_blueprint(auth_bp,     url_prefix="/api/auth")
    app.register_blueprint(workout_bp,  url_prefix="/api/workout")
    app.register_blueprint(food_bp,     url_prefix="/api/food")
    app.register_blueprint(water_bp,    url_prefix="/api/water")
    app.register_blueprint(cardio_bp,   url_prefix="/api/cardio")
    app.register_blueprint(sleep_bp,    url_prefix="/api/sleep")
    app.register_blueprint(notes_bp,    url_prefix="/api/notes")
    app.register_blueprint(plan_bp,     url_prefix="/api/plan")
    app.register_blueprint(progress_bp, url_prefix="/api/progress")

    # ── CLI commands ──────────────────────────────────────────────────────────

    @app.cli.command("seed")
    def seed():
        """Seed all initial data — foods + plan"""
        from seeders.food_seeder import seed_foods
        from seeders.plan_seeder import seed_plan
        seed_foods()
        seed_plan()
        print("✅ All seeders complete")

    @app.cli.command("seed-foods")
    def seed_foods_only():
        """Seed only food items"""
        from seeders.food_seeder import seed_foods
        seed_foods()

    @app.cli.command("seed-plan")
    def seed_plan_only():
        """Seed only the workout plan"""
        from seeders.plan_seeder import seed_plan
        seed_plan()

    @app.cli.command("seed-demo")
    def seed_demo():
        """Seed 14 days of realistic demo data for testing all screens.
        
        Creates user: demo / demo123 with full history across all modules.
        Requires foods + plan to be seeded first (flask seed).
        """
        from seeders.demo_seeder import seed_demo as _seed_demo
        _seed_demo()

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=5000, debug=True)
