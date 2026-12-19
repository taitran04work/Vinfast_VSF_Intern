"""Hàm thuần: rate-limit, mật khẩu, token phiên, kiểu dữ liệu, cấu hình."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi import Response
from pydantic import TypeAdapter, ValidationError

from app.config import DEV_SECRET, Settings
from app.ratelimit import SlidingWindowLimiter
from app.schemas.common import BookingDate, IdNumber, LicensePlate, Password, mask_id_number, today_vn
from app.security import (
    SESSION_COOKIE,
    Session,
    create_session_token,
    decode_session_token,
    hash_password,
    hash_token,
    new_reset_token,
    set_session_cookie,
    verify_password,
)


def test_sliding_window_allows_again_after_window():
    now = [0.0]
    lim = SlidingWindowLimiter(clock=lambda: now[0])
    assert lim.hit("k", 2, 10) is None
    assert lim.hit("k", 2, 10) is None
    assert lim.hit("k", 2, 10) == pytest.approx(10)
    assert lim.hit("other", 2, 10) is None  # khoá khác đếm riêng
    now[0] = 10.01
    assert lim.hit("k", 2, 10) is None


def test_password_hash_and_verify():
    h = hash_password("Matkhau123")
    assert h.startswith("$2b$10$")
    assert verify_password("Matkhau123", h)
    assert not verify_password("matkhau123", h)
    assert not verify_password("Matkhau123", None)
    assert not verify_password("Matkhau123", "khong-phai-hash")


def test_reset_token_only_hash_is_stored():
    token, digest = new_reset_token()
    assert len(token) >= 40
    assert digest == hash_token(token) != token


def test_session_token_roundtrip_and_expiry():
    s = Session(user_id="u1", role="admin", version=3)
    assert decode_session_token(create_session_token(s, remember=False)) == s
    assert decode_session_token(create_session_token(s, remember=True)).remember is True

    old = datetime.now(UTC) - timedelta(days=2)
    assert decode_session_token(create_session_token(s, remember=False, now=old)) is None
    assert decode_session_token(create_session_token(s, remember=True, now=old)).user_id == "u1"


def test_session_token_rejects_tampering():
    token = create_session_token(Session("u1", "user", 0), remember=False)
    head, payload, sig = token.split(".")
    assert decode_session_token(f"{head}.{payload}.{sig[::-1]}") is None
    assert decode_session_token("rac") is None


def test_session_cookie_attributes():
    res = Response()
    set_session_cookie(res, "tok", remember=True)
    cookie = res.headers["set-cookie"]
    assert cookie.startswith(f"{SESSION_COOKIE}=tok")
    assert "HttpOnly" in cookie and "SameSite=lax" in cookie and "Max-Age=2592000" in cookie

    res = Response()
    set_session_cookie(res, "tok", remember=False)
    assert "Max-Age" not in res.headers["set-cookie"]


@pytest.mark.parametrize(
    ("type_", "value", "expected"),
    [
        (IdNumber, "001203004567", "001203004567"),
        (LicensePlate, "30a-123.45", "30A-123.45"),
        (LicensePlate, "51K 12345", "51K12345"),
        (Password, "abcdef12", "abcdef12"),
    ],
)
def test_formats_accept(type_, value, expected):
    assert TypeAdapter(type_).validate_python(value) == expected


@pytest.mark.parametrize(
    ("type_", "value", "code"),
    [
        (IdNumber, "12345", "idNumberInvalid"),
        (LicensePlate, "ABC", "plateInvalid"),
        (Password, "abcdefgh", "passwordWeak"),
        (Password, "a1" * 40, "passwordTooLong"),
        (BookingDate, today_vn() - timedelta(days=1), "dateInPast"),
        (BookingDate, today_vn() + timedelta(days=61), "dateTooFar"),
    ],
)
def test_formats_reject_with_code(type_, value, code):
    with pytest.raises(ValidationError) as exc:
        TypeAdapter(type_).validate_python(value)
    assert exc.value.errors()[0]["type"] == code


def test_booking_today_is_allowed():
    assert TypeAdapter(BookingDate).validate_python(today_vn()) == today_vn()


def test_mask_id_number():
    assert mask_id_number("001203004567") == "********4567"


def test_settings_normalise_and_guard_production():
    s = Settings(database_url="postgresql://u:p@db:5432/x", site_url="https://vfast.example/path")
    assert s.database_url == "postgresql+psycopg://u:p@db:5432/x"
    assert s.site_url == "https://vfast.example"
    with pytest.raises(ValidationError):
        Settings(env="production", auth_secret=DEV_SECRET)
    with pytest.raises(ValidationError):
        Settings(env="production", auth_secret="ngan")
    assert Settings(env="production", auth_secret="x" * 32).is_production
