# tests/conftest.py
# Each test gets a fresh in-memory SQLite database and a logged-in test user.
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import create_app  # noqa: E402
from extensions import db  # noqa: E402
from models import FoodItem  # noqa: E402


@pytest.fixture
def app():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "JWT_SECRET_KEY": "test-secret-key-that-is-long-enough-32b",
    })
    with app.app_context():
        db.create_all()
        db.session.add(FoodItem(name="White Rice (cooked)", calories_per_100g=130,
                                protein_per_100g=2.7, carbs_per_100g=28, fat_per_100g=0.3))
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


def register(client, username="tester", email="tester@example.com"):
    return client.post("/api/auth/register", json={
        "username": username, "password": "secret123", "email": email,
        "first_name": "Test", "last_name": "User",
        "age": 27, "height": 175, "start_weight": 80, "target_weight": 72,
    })


@pytest.fixture
def auth(client):
    """Headers for a logged-in user (browser in India)."""
    token = register(client).get_json()["access_token"]
    return {"Authorization": f"Bearer {token}", "X-Timezone": "Asia/Kolkata"}


@pytest.fixture
def other_auth(client):
    token = register(client, "someone_else", "else@example.com").get_json()["access_token"]
    return {"Authorization": f"Bearer {token}", "X-Timezone": "Asia/Kolkata"}
