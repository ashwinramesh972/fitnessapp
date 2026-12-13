def test_log_and_delete_water(client, auth):
    r = client.post("/api/water/log", json={"amount_ml": 500}, headers=auth)
    assert r.status_code == 201
    log_id = r.get_json()["log_id"]

    assert client.get("/api/water/today", headers=auth).get_json()["total_ml"] == 500

    r = client.delete(f"/api/water/{log_id}", headers=auth)
    assert r.status_code == 200
    assert client.get("/api/water/today", headers=auth).get_json()["total_ml"] == 0


def test_water_rejects_huge_negative_and_non_numbers(client, auth):
    for bad in (999999, 5001, -500, 0, "abc", True):
        r = client.post("/api/water/log", json={"amount_ml": bad}, headers=auth)
        assert r.status_code == 400, bad


def test_water_allows_the_maximum(client, auth):
    assert client.post("/api/water/log", json={"amount_ml": 5000}, headers=auth).status_code == 201


def test_cannot_delete_someone_elses_water(client, auth, other_auth):
    log_id = client.post("/api/water/log", json={"amount_ml": 250}, headers=auth).get_json()["log_id"]
    assert client.delete(f"/api/water/{log_id}", headers=other_auth).status_code == 403


def test_delete_missing_water_entry(client, auth):
    assert client.delete("/api/water/9999", headers=auth).status_code == 404


def test_water_needs_login(client):
    assert client.delete("/api/water/1").status_code == 401
