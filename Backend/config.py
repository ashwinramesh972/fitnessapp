import os

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-key")

    DATABASE_URL = os.getenv("DATABASE_URL")

    if DATABASE_URL:
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://")

    SQLALCHEMY_DATABASE_URI = DATABASE_URL or "sqlite:///fitness.db"

    SQLALCHEMY_TRACK_MODIFICATIONS = False