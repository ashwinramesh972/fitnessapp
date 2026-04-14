# logger.py
# Structured per-date file logging for FitOS backend.
# Creates logs/ directory with daily rotating log files.
# Usage: from logger import get_logger; logger = get_logger(__name__)

import logging
import os
from logging.handlers import TimedRotatingFileHandler

LOGS_DIR = os.path.join(os.path.dirname(__file__), "logs")

_SENSITIVE_FIELDS = {"password", "current_password", "new_password", "refresh_token"}


def _ensure_logs_dir():
    os.makedirs(LOGS_DIR, exist_ok=True)


def _make_handler(filename, level=logging.DEBUG):
    """Create a daily rotating file handler."""
    _ensure_logs_dir()
    path = os.path.join(LOGS_DIR, filename)
    handler = TimedRotatingFileHandler(
        path,
        when="midnight",       # rotate at midnight
        interval=1,
        backupCount=30,        # keep 30 days
        encoding="utf-8",
    )
    handler.setLevel(level)
    handler.setFormatter(logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)-25s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    ))
    # Add date suffix to rotated files
    handler.suffix = "%Y-%m-%d"
    return handler


def setup_logging(app):
    """
    Attach structured logging to a Flask app.
    Call this inside create_app() after app is created.

    Creates:
      logs/app.log      → INFO+  (all requests, general info)
      logs/error.log    → ERROR+ (exceptions with tracebacks)
      logs/access.log   → INFO+  (HTTP access log)
    """
    _ensure_logs_dir()

    # Root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(logging.DEBUG)

    # Console handler (dev only — suppressed in production via env)
    if app.config.get("ENV", "development") == "development":
        console = logging.StreamHandler()
        console.setLevel(logging.DEBUG)
        console.setFormatter(logging.Formatter(
            "%(asctime)s | %(levelname)-8s | %(name)-20s | %(message)s",
            datefmt="%H:%M:%S",
        ))
        root_logger.addHandler(console)

    # App log: INFO and above
    root_logger.addHandler(_make_handler("app.log", logging.INFO))

    # Error log: ERROR and above
    root_logger.addHandler(_make_handler("error.log", logging.ERROR))

    # Silence noisy libraries
    logging.getLogger("werkzeug").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)

    app.logger.info("Logging initialised → %s", LOGS_DIR)


def get_logger(name: str) -> logging.Logger:
    """Get a named logger. Use at module level: logger = get_logger(__name__)"""
    return logging.getLogger(name)


def redact(data: dict) -> dict:
    """
    Return a copy of dict with sensitive field values replaced by '***'.
    Safe to log request bodies.
    """
    if not isinstance(data, dict):
        return data
    return {
        k: "***" if k.lower() in _SENSITIVE_FIELDS else v
        for k, v in data.items()
    }