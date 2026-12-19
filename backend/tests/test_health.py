from app import db


def test_health_ok_when_db_up(client, requires_db):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "db": "ok", "version": "dev"}
    assert res.headers["x-request-id"]


def test_health_503_when_db_down(client, monkeypatch):
    monkeypatch.setattr(db, "ping", lambda: False)
    res = client.get("/api/v1/health")
    assert res.status_code == 503
    assert res.json()["db"] == "down"


def test_unknown_route_uses_error_format(client):
    res = client.get("/api/v1/khong-co")
    assert res.status_code == 404
    assert res.json() == {"error": {"code": "notFound", "message": "Not Found"}}


def test_docs_available_outside_production(client):
    assert client.get("/api/v1/openapi.json").status_code == 200
