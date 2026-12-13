import pytest

from config import check_production_secrets
from tests.conftest import register


@pytest.mark.parametrize("username", ["bad name_", "a$b_c", "hi!_", "dot.user"])
def test_invalid_usernames_rejected(client, username):
    r = register(client, username, f"{abs(hash(username))}@example.com")
    assert r.status_code == 400
    assert r.get_json()["field"] == "username"


@pytest.mark.parametrize("username", ["ashwin", "ashwin_p", "user_123"])
def test_valid_usernames_accepted(client, username):
    assert register(client, username, f"{username}@example.com").status_code == 201


def test_refuses_default_secret_in_production(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://example")
    with pytest.raises(RuntimeError):
        check_production_secrets({"JWT_SECRET_KEY": "dev-key"})


def test_allows_real_secret_in_production(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://example")
    check_production_secrets({"JWT_SECRET_KEY": "a-long-random-value"})


def test_default_secret_ok_for_local_sqlite(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    check_production_secrets({"JWT_SECRET_KEY": "dev-key"})
