from datetime import date, timedelta


def _log(client, auth, **body):
    payload = {"sleep_type": "main", "from_time": "23:30", "to_time": "07:00"}
    payload.update(body)
    return client.post("/api/sleep/log", json=payload, headers=auth)


def test_night_sleep_across_midnight(client, auth):
    r = _log(client, auth)
    assert r.status_code == 201
    assert r.get_json()["duration_hours"] == 7.5


def test_nap_that_ends_before_it_starts_is_rejected(client, auth):
    r = _log(client, auth, sleep_type="nap", from_time="15:00", to_time="14:00")
    assert r.status_code == 400
    assert r.get_json()["field"] == "to_time"


def test_valid_nap(client, auth):
    r = _log(client, auth, sleep_type="nap", from_time="14:00", to_time="15:00")
    assert r.status_code == 201
    assert r.get_json()["duration_hours"] == 1


def test_same_start_and_end_rejected(client, auth):
    assert _log(client, auth, from_time="07:00", to_time="07:00").status_code == 400


def test_future_date_rejected(client, auth):
    future = (date.today() + timedelta(days=30)).isoformat()
    r = _log(client, auth, date=future)
    assert r.status_code == 400
    assert r.get_json()["field"] == "date"


def test_past_date_allowed(client, auth):
    past = (date.today() - timedelta(days=3)).isoformat()
    assert _log(client, auth, date=past).status_code == 201
