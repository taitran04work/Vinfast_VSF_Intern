"""Đặt lịch F-21/F-22 và tài khoản F-40/F-42 (SPEC §6.8)."""

from datetime import date, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.models import Subscriber
from app.schemas.common import today_vn
from app.services.bookings import booking_config, next_maintenance
from tests.conftest import ORIGIN
from tests.test_orders import ORDER, signup

TOMORROW = (today_vn() + timedelta(days=1)).isoformat()
TEST_DRIVE = {
    "kind": "test_drive",
    "modelSlug": "vf-8",
    "fullName": "Trần Thị B",
    "phone": "0987654321",
    "email": "b@example.com",
    "date": TOMORROW,
    "timeslot": "09:00-10:00",
    "provinceCode": "ha-noi",
    "consent": True,
}
SERVICE = {
    "kind": "service",
    "modelSlug": "vf-8",
    "fullName": "Trần Thị B",
    "phone": "0987654321",
    "date": TOMORROW,
    "timeslot": "13:30-14:30",
    "provinceCode": "ha-noi",
    "locationSlug": "xuong-dich-vu-vinfast-ha-noi",
    "odoKm": 12000,
    "licensePlate": "30A-123.45",
    "services": ["ms-inspection", "rb-pads"],
}


def book(client, body, **overrides):
    return client.post("/api/v1/bookings", json={**body, **overrides}, headers=ORIGIN)


def test_booking_config_and_maintenance_hint():
    cfg = booking_config()
    assert "09:00-10:00" in cfg.timeslots and "rb-abs" in cfg.service_codes
    assert "maintenance" not in cfg.service_codes  # chỉ mã lá
    assert next_maintenance(date(2026, 1, 1), None) == date(2026, 7, 2)
    assert next_maintenance(date(2026, 1, 1), date(2026, 3, 1)) == date(2026, 3, 1)


def test_test_drive_as_guest(client, requires_db, session):
    res = book(client, TEST_DRIVE, newsletter=True)
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["kind"] == "test_drive" and body["status"] == "new" and body["model"]["slug"] == "vf-8"
    assert session.get(Subscriber, "b@example.com") is not None


def test_test_drive_validation(client, requires_db):
    res = book(
        client,
        TEST_DRIVE,
        consent=False,
        modelSlug="nope",
        timeslot="03:00-04:00",
        date=(today_vn() - timedelta(days=1)).isoformat(),
    )
    assert res.status_code == 400
    assert res.json()["error"]["fields"] == {"date": "dateInPast"}  # lỗi định dạng báo trước
    res = book(client, TEST_DRIVE, consent=False, modelSlug="nope", timeslot="03:00-04:00")
    assert res.json()["error"]["fields"] == {
        "consent": "consentRequired",
        "modelSlug": "invalidChoice",
        "timeslot": "invalidChoice",
    }


def test_service_booking_rules(client, requires_db):
    assert book(client, SERVICE).status_code == 201
    res = book(client, SERVICE, locationSlug="vinfast-ha-noi", services=["khong-co"])
    assert res.json()["error"]["fields"] == {"locationSlug": "invalidChoice", "services": "invalidChoice"}
    res = book(client, SERVICE, provinceCode="da-nang")  # xưởng không ở tỉnh đã chọn
    assert res.json()["error"]["fields"] == {"locationSlug": "invalidChoice"}
    res = book(client, SERVICE, odoKm=-1, services=[])
    assert set(res.json()["error"]["fields"]) == {"odoKm", "services"}


def test_logged_in_bookings_show_in_account(client, requires_db):
    signup(client)
    book(client, TEST_DRIVE)
    book(client, SERVICE)
    mine = client.get("/api/v1/bookings")
    assert mine.status_code == 200 and {b["kind"] for b in mine.json()} == {"test_drive", "service"}


def test_bookings_list_requires_login(client, requires_db):
    book(client, TEST_DRIVE)  # khách vãng lai: không gắn với ai
    assert client.get("/api/v1/bookings").status_code == 401


def test_public_form_rate_limit(client, requires_db):
    codes = [book(client, TEST_DRIVE).status_code for _ in range(6)]
    assert codes == [201] * 5 + [429]


def test_patch_me(client, requires_db):
    signup(client)
    res = client.patch(
        "/api/v1/me",
        json={"phone": "0912345678", "birthDate": "1999-05-01", "address": " Hà Nội "},
        headers=ORIGIN,
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["phone"] == "0912345678" and body["birthDate"] == "1999-05-01" and body["address"] == "Hà Nội"
    assert body["name"] == "Nguyễn Văn A"  # không gửi thì giữ nguyên

    bad = client.patch("/api/v1/me", json={"name": None, "birthDate": "2999-01-01"}, headers=ORIGIN)
    assert bad.json()["error"]["fields"] == {"birthDate": "birthDateInvalid"}
    bad = client.patch("/api/v1/me", json={"name": None}, headers=ORIGIN)
    assert bad.json()["error"]["fields"] == {"name": "required"}
    cleared = client.patch("/api/v1/me", json={"address": None}, headers=ORIGIN)
    assert cleared.json()["address"] is None


def test_newsletter_toggle(client, requires_db, session):
    signup(client)
    on = client.put("/api/v1/me/newsletter", json={"subscribed": True}, headers=ORIGIN)
    assert on.status_code == 200 and on.json()["newsletter"] is True
    off = client.put(
        "/api/v1/me/newsletter",
        json={"subscribed": False, "reason": "other", "reasonText": "Đổi email"},
        headers=ORIGIN,
    )
    assert off.json()["newsletter"] is False
    sub = session.scalar(select(Subscriber).where(Subscriber.email == "a@example.com"))
    assert sub.unsubscribed_at is not None and sub.unsubscribe_reason == "other: Đổi email"


def test_my_vehicles_from_paid_orders(app, client, requires_db):
    signup(client)
    assert client.get("/api/v1/me/vehicles").json() == []
    code = client.post("/api/v1/orders", json=ORDER, headers=ORIGIN).json()["code"]
    client.post("/api/v1/orders", json=ORDER, headers=ORIGIN)  # đơn chưa thanh toán: không tính
    client.post(f"/api/v1/orders/{code}/mock-payment", json={"outcome": "success"}, headers=ORIGIN)

    cars = client.get("/api/v1/me/vehicles").json()
    assert [c["orderCode"] for c in cars] == [code] and cars[0]["maintenanceBooked"] is False

    book(client, SERVICE)
    cars = client.get("/api/v1/me/vehicles").json()
    assert cars[0]["maintenanceBooked"] is True and cars[0]["nextMaintenance"] == TOMORROW

    with TestClient(app) as other:
        signup(other, "c@example.com")
        assert other.get("/api/v1/me/vehicles").json() == []
