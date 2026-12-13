from flask import Flask, request, jsonify, g
from flask_cors import CORS
from flask_jwt_extended import exceptions as jwt_exceptions
from config import Config, check_production_secrets
from extensions import db, migrate, jwt
from logger import setup_logging, get_logger
import time

logger = get_logger(__name__)


def create_app(config_overrides=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if config_overrides:
        app.config.update(config_overrides)
    check_production_secrets(app.config)

    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # ── Phase 2: structured logging ───────────────────────────────────────────
    setup_logging(app)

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

    # ── Request / response logging ────────────────────────────────────────────

    @app.before_request
    def before_request():
        g.start_time = time.time()

    @app.after_request
    def after_request(response):
        duration_ms = round((time.time() - g.start_time) * 1000, 1)
        logger.info(
            "%s %s → %d  (%.1fms)",
            request.method,
            request.path,
            response.status_code,
            duration_ms,
        )
        return response

    @app.errorhandler(404)
    def not_found(e):
        logger.warning("404 %s %s", request.method, request.path)
        return jsonify({"error": "Endpoint not found", "code": 404}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({"error": "Method not allowed", "code": 405}), 405

    @app.errorhandler(500)
    def internal_error(e):
        logger.exception("500 Internal Server Error: %s %s", request.method, request.path)
        return jsonify({"error": "An internal server error occurred", "code": 500}), 500

    # Phase 2: Better JWT error messages
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({
            "error":     "Your session has expired. Please log in again.",
            "code":      401,
            "error_type": "token_expired",
        }), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return jsonify({
            "error":     "Invalid authentication token.",
            "code":      401,
            "error_type": "invalid_token",
        }), 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return jsonify({
            "error":     "Authentication required.",
            "code":      401,
            "error_type": "missing_token",
        }), 401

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
        from seeders.food_seeder import seed_foods
        seed_foods()

    @app.cli.command("seed-plan")
    def seed_plan_only():
        from seeders.plan_seeder import seed_plan
        seed_plan()

    @app.cli.command("seed-demo")
    def seed_demo():
        """Seed 14 days of realistic demo data."""
        from seeders.demo_seeder import seed_demo as _seed_demo
        _seed_demo()

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=5000, debug=True)