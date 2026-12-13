def _log(client, auth, grams):
    return client.post("/api/food/log", json={
        "meal_number": 1, "items": [{"food_item_id": 1, "grams": grams}],
    }, headers=auth)


def test_log_food(client, auth):
    r = _log(client, auth, 200)
    assert r.status_code == 201
    assert r.get_json()["totals"]["calories"] == 260


def test_non_numeric_grams_is_a_400_not_a_crash(client, auth):
    r = _log(client, auth, "abc")
    assert r.status_code == 400
    assert r.get_json()["field"] == "grams"


def test_huge_amount_rejected(client, auth):
    assert _log(client, auth, 5_000_000).status_code == 400
    assert _log(client, auth, 5000).status_code == 201


def test_zero_or_negative_rejected(client, auth):
    assert _log(client, auth, 0).status_code == 400
    assert _log(client, auth, -200).status_code == 400
