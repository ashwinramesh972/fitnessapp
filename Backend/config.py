import os

_DEFAULT_SECRET = "dev-key"


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", _DEFAULT_SECRET)

    # Signs the login tokens. Falls back to SECRET_KEY so existing setups keep working.
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or SECRET_KEY

    DATABASE_URL = os.getenv("DATABASE_URL")

    if DATABASE_URL:
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://")

    SQLALCHEMY_DATABASE_URI = DATABASE_URL or "sqlite:///fitness.db"

    SQLALCHEMY_TRACK_MODIFICATIONS = False


def check_production_secrets(config):
    """
    With a real database configured (production), refuse to start on the
    default secret: anyone who knows "dev-key" could forge login tokens.
    """
    if config.get("TESTING"):
        return
    if os.getenv("DATABASE_URL") and config.get("JWT_SECRET_KEY") == _DEFAULT_SECRET:
        raise RuntimeError(
            "JWT_SECRET_KEY (or SECRET_KEY) is not set. Set a long random value in "
            "the server's environment variables before starting in production."
        )
