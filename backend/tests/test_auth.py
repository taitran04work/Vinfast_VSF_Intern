"""Luồng xác thực F-03 (SPEC §6.4, §6.12)."""

from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.models import Subscriber
from app.ratelimit import limiter
from app.security import SESSION_COOKIE
from tests.conftest import ORIGIN

REGISTER = {
    "name": "Nguyễn Văn A",
    "email": "A@Example.com",
    "password": "Matkhau123",
    "confirmPassword": "Matkhau123",
    "consent": True,
}


def register(client, **overrides):
    return client.post("/api/v1/auth/register", json={**REGISTER, **overrides}, headers=ORIGIN)


def login(client, email="a@example.com", password="Matkhau123", **extra):
    return client.post(
        "/api/v1/auth/login", json={"email": email, "password": password, **extra}, headers=ORIGIN
    )


@pytest.fixture
def auth_client(client, requires_db):
    return client


def test_register_logs_in_and_me_works(auth_client):
    res = register(auth_client, newsletter=True)
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["email"] == "a@example.com" and body["role"] == "user" and "passwordHash" not in body
    cookie = res.headers["set-cookie"]
    assert cookie.startswith(f"{SESSION_COOKIE}=") and "HttpOnly" in cookie and "Max-Age" not in cookie

    me = auth_client.get("/api/v1/me")
    assert me.status_code == 200 and me.json()["name"] == "Nguyễn Văn A"


def test_register_subscribes_newsletter(auth_client, session):
    register(auth_client, newsletter=True)
    assert session.scalar(select(Subscriber.source).where(Subscriber.email == "a@example.com")) == "register"


def test_register_validation_codes(auth_client):
    res = register(auth_client, password="abcdefgh", confirmPassword="x", consent=False, email="sai")
    assert res.status_code == 400
    assert res.json()["error"]["fields"] == {"password": "passwordWeak", "email": "emailInvalid"}

    res = register(auth_client, confirmPassword="Khac12345", consent=False)
    assert res.json()["error"]["fields"] == {
        "confirmPassword": "passwordMismatch",
        "consent": "consentRequired",
    }


def test_register_duplicate_email(auth_client):
    register(auth_client)
    res = register(auth_client, email="a@EXAMPLE.com")
    assert res.status_code == 400 and res.json()["error"]["fields"] == {"email": "emailTaken"}


def test_login_logout(auth_client):
    register(auth_client)
    auth_client.cookies.clear()
    assert auth_client.get("/api/v1/me").status_code == 401

    res = login(auth_client, remember=True)
    assert res.status_code == 200
    assert "Max-Age=2592000" in res.headers["set-cookie"]
    assert auth_client.get("/api/v1/me").status_code == 200

    assert auth_client.post("/api/v1/auth/logout", headers=ORIGIN).status_code == 204
    assert auth_client.get("/api/v1/me").status_code == 401


def test_login_same_error_for_unknown_email_and_wrong_password(auth_client):
    register(auth_client)
    a = login(auth_client, password="SaiMatKhau1")
    b = login(auth_client, email="khong@co.vn")
    assert a.status_code == b.status_code == 401
    assert (
        a.json()
        == b.json()
        == {"error": {"code": "invalidCredentials", "message": "Email hoặc mật khẩu không đúng"}}
    )


def test_login_rate_limited_after_5_attempts(auth_client):
    register(auth_client)
    for _ in range(5):
        assert login(auth_client, password="SaiMatKhau1").status_code == 401
    res = login(auth_client)  # đúng mật khẩu nhưng đã quá giới hạn
    assert res.status_code == 429 and int(res.headers["retry-after"]) > 0


def test_tampered_or_foreign_cookie_is_rejected(auth_client):
    auth_client.cookies.set(SESSION_COOKIE, "abc.def.ghi")
    assert auth_client.get("/api/v1/me").status_code == 401


def test_change_password_revokes_other_sessions(app, auth_client):
    register(auth_client)
    other = TestClient(app)
    assert login(other).status_code == 200
    assert other.get("/api/v1/me").status_code == 200

    res = auth_client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "Matkhau123", "newPassword": "MoiHon4567", "confirmPassword": "MoiHon4567"},
        headers=ORIGIN,
    )
    assert res.status_code == 200
    assert auth_client.get("/api/v1/me").status_code == 200  # phiên hiện tại được cấp token mới
    assert other.get("/api/v1/me").status_code == 401  # trình duyệt khác bị đăng xuất
    limiter.reset()
    assert login(other, password="MoiHon4567").status_code == 200


def test_change_password_wrong_current(auth_client):
    register(auth_client)
    res = auth_client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "Sai1234567", "newPassword": "MoiHon4567", "confirmPassword": "MoiHon4567"},
        headers=ORIGIN,
    )
    assert res.status_code == 400 and res.json()["error"]["fields"] == {
        "currentPassword": "passwordIncorrect"
    }


def test_change_password_requires_login(auth_client):
    res = auth_client.post(
        "/api/v1/auth/change-password",
        json={"currentPassword": "a", "newPassword": "MoiHon4567", "confirmPassword": "MoiHon4567"},
        headers=ORIGIN,
    )
    assert res.status_code == 401


def test_forgot_and_reset_password(app, auth_client):
    register(auth_client)
    unknown = auth_client.post("/api/v1/auth/forgot-password", json={"email": "khong@co.vn"}, headers=ORIGIN)
    assert unknown.status_code == 202 and unknown.json()["resetUrl"] is None

    res = auth_client.post(
        "/api/v1/auth/forgot-password", json={"email": "a@example.com", "locale": "en"}, headers=ORIGIN
    )
    assert res.status_code == 202
    url = res.json()["resetUrl"]
    assert url.startswith("http://testserver/en/dat-lai-mat-khau?token=")
    token = parse_qs(urlsplit(url).query)["token"][0]

    body = {"token": token, "password": "DatLai9999", "confirmPassword": "DatLai9999"}
    assert auth_client.post("/api/v1/auth/reset-password", json=body, headers=ORIGIN).status_code == 200
    # Dùng lại token lần hai: hết hiệu lực
    again = auth_client.post("/api/v1/auth/reset-password", json=body, headers=ORIGIN)
    assert again.status_code == 400 and again.json()["error"]["code"] == "resetTokenInvalid"
    # Phiên cũ bị thu hồi, mật khẩu mới dùng được
    assert auth_client.get("/api/v1/me").status_code == 401
    assert login(auth_client, password="DatLai9999").status_code == 200


def test_seeded_demo_account_can_log_in(auth_client, session):
    from app.seed import seed_users

    seed_users(session)
    session.commit()
    assert login(auth_client, email="demo@example.com", password="Demo1234").status_code == 200
