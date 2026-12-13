def _log(client, auth, minutes):
    return client.post("/api/cardio/log", json={
        "activity_type": "jog", "duration_minutes": minutes,
    }, headers=auth)


def test_log_cardio(client, auth):
    assert _log(client, auth, 30).status_code == 201


def test_cardio_limits(client, auth):
    for bad in (0, -30, 601, "30", 99999):
        assert _log(client, auth, bad).status_code == 400, bad
    assert _log(client, auth, 600).status_code == 201
