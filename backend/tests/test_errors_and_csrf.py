"""Định dạng lỗi (SPEC §6.6) và chặn CSRF (SPEC §6.4), thử qua một router tạm chỉ có trong test."""

import pytest
from fastapi import APIRouter, Depends
from fastapi.testclient import TestClient

from app.errors import ApiError
from app.ratelimit import limiter, rate_limit
from app.schemas.common import ApiModel, Email, Phone
from tests.conftest import ORIGIN


class LeadIn(ApiModel):
    full_name: str
    phone: Phone
    email: Email | None = None


@pytest.fixture
def client(app):
    router = APIRouter(prefix="/api/v1/_test")

    @router.post("/lead")
    def lead(body: LeadIn) -> dict:
        return body.model_dump(by_alias=True)

    @router.post("/conflict")
    def conflict() -> dict:
        raise ApiError(409, "voucherExhausted", "Mã ưu đãi đã hết lượt")

    @router.post("/limited", dependencies=[Depends(rate_limit("test", 2, 60))])
    def limited() -> dict:
        return {"ok": True}

    @router.get("/boom")
    def boom() -> dict:
        raise RuntimeError("không được lộ ra ngoài")

    app.include_router(router)
    limiter.reset()
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c


def test_valid_body_is_normalised_and_camel_case(client):
    res = client.post(
        "/api/v1/_test/lead",
        json={"fullName": "An", "phone": "+84 912.345-678", "email": " An@Example.COM "},
        headers=ORIGIN,
    )
    assert res.status_code == 200
    assert res.json() == {"fullName": "An", "phone": "0912345678", "email": "an@example.com"}


def test_validation_errors_map_to_field_codes(client):
    res = client.post("/api/v1/_test/lead", json={"phone": "123", "email": "x@", "extra": 1}, headers=ORIGIN)
    assert res.status_code == 400
    body = res.json()["error"]
    assert body["code"] == "invalidInput"
    assert body["fields"] == {
        "fullName": "required",
        "phone": "phoneInvalid",
        "email": "emailInvalid",
        "extra": "unknownField",
    }


def test_invalid_json(client):
    res = client.post(
        "/api/v1/_test/lead",
        content="{not json",
        headers={**ORIGIN, "Content-Type": "application/json"},
    )
    assert res.status_code == 400
    assert res.json()["error"]["fields"] == {"_body": "invalidJson"}


def test_api_error(client):
    res = client.post("/api/v1/_test/conflict", headers=ORIGIN)
    assert res.status_code == 409
    assert res.json() == {"error": {"code": "voucherExhausted", "message": "Mã ưu đãi đã hết lượt"}}


def test_unexpected_error_hides_details(client):
    res = client.get("/api/v1/_test/boom")
    assert res.status_code == 500
    assert res.json() == {"error": {"code": "internalError", "message": "Đã có lỗi xảy ra"}}


@pytest.mark.parametrize("headers", [{}, {"Origin": "https://evil.example"}, {"Origin": "null"}])
def test_write_without_matching_origin_is_forbidden(client, headers):
    res = client.post("/api/v1/_test/conflict", headers=headers)
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "invalidOrigin"


def test_form_encoded_body_is_rejected(client):
    res = client.post(
        "/api/v1/_test/lead",
        content="fullName=An",
        headers={**ORIGIN, "Content-Type": "application/x-www-form-urlencoded"},
    )
    assert res.status_code == 415
    assert res.json()["error"]["code"] == "unsupportedMediaType"


def test_get_needs_no_origin(client):
    assert client.get("/api/v1/health").status_code in (200, 503)


def test_rate_limit_returns_429_with_retry_after(client):
    for _ in range(2):
        assert client.post("/api/v1/_test/limited", headers=ORIGIN).status_code == 200
    res = client.post("/api/v1/_test/limited", headers=ORIGIN)
    assert res.status_code == 429
    assert res.json()["error"]["code"] == "rateLimited"
    assert 1 <= int(res.headers["retry-after"]) <= 60
