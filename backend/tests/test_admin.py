"""Trang quản trị F-50: quyền, bảng giao dịch, đổi trạng thái, CSV, CRUD danh mục."""

import copy

import pytest
from sqlalchemy import select, text

from app import db
from app.models import Voucher
from app.seed import seed_users
from tests.conftest import ORIGIN
from tests.test_bookings_me import SERVICE, book
from tests.test_orders import create, signup

NEW_CAR = {
    "slug": "vf-test",
    "name": "VF Test",
    "type": "car",
    "group": "personal",
    "segment": "C",
    "seats": 5,
    "seatsLabel": None,
    "rangeKm": 400,
    "rangeStandard": "NEDC",
    "basePrice": 700_000_000,
    "depositAmount": 15_000_000,
    "image": None,
    "order": 99,
    "active": True,
    "variants": [
        {"slug": "eco", "name": "Eco", "price": 700_000_000},
        {"slug": "plus", "name": "Plus", "price": 780_000_000},
    ],
    "colors": [
        {
            "slug": "trang",
            "name": "Trắng",
            "hex": "#FFFFFF",
            "tier": "basic",
            "surcharge": 0,
            "type": "exterior",
        },
        {
            "slug": "do",
            "name": "Đỏ",
            "hex": "#AA0000",
            "tier": "premium",
            "surcharge": 8_000_000,
            "type": "exterior",
        },
    ],
    "batteryOptions": [],
    "specs": {"battery": "60 kWh"},
}


@pytest.fixture
def admin(client, requires_db, session):
    seed_users(session)
    session.commit()
    res = client.post(
        "/api/v1/auth/login", json={"email": "admin@example.com", "password": "Admin1234"}, headers=ORIGIN
    )
    assert res.status_code == 200, res.text
    return client


@pytest.fixture
def new_car(admin):
    res = admin.post("/api/v1/admin/vehicles", json=NEW_CAR, headers=ORIGIN)
    assert res.status_code == 201, res.text
    yield res.json()
    admin.delete("/api/v1/admin/vehicles/vf-test", headers=ORIGIN)


def test_admin_requires_admin_role(client, requires_db):
    assert client.get("/api/v1/admin/orders").status_code == 401
    signup(client)
    assert client.get("/api/v1/admin/orders").status_code == 403
    assert client.put("/api/v1/admin/settings/fees", json={}, headers=ORIGIN).status_code == 403


def test_order_list_status_and_csv(admin):
    signup(admin, "khach@example.com")  # đăng nhập khách để đặt đơn
    code = create(admin, voucherCode="INTERN10M").json()["code"]
    admin.post("/api/v1/auth/logout", headers=ORIGIN)
    admin.post(
        "/api/v1/auth/login", json={"email": "admin@example.com", "password": "Admin1234"}, headers=ORIGIN
    )

    page = admin.get("/api/v1/admin/orders", params={"status": "pending", "q": code[-4:]}).json()
    assert page["total"] == 1 and page["items"][0]["code"] == code and page["pageSize"] == 20
    assert admin.get("/api/v1/admin/orders", params={"status": "xyz"}).status_code == 400

    # Huỷ đơn pending: hoàn lượt voucher; đơn đã huỷ không mở lại được
    res = admin.patch(f"/api/v1/admin/orders/{code}", json={"status": "cancelled"}, headers=ORIGIN)
    assert res.json()["status"] == "cancelled"
    assert admin.get("/api/v1/admin/stats").json()["orders"] == {"cancelled": 1}
    res = admin.patch(f"/api/v1/admin/orders/{code}", json={"status": "paid"}, headers=ORIGIN)
    assert res.status_code == 409

    csv = admin.get("/api/v1/admin/export/orders.csv")
    assert csv.headers["content-type"].startswith("text/csv")
    lines = csv.content.decode("utf-8-sig").splitlines()
    assert lines[0].startswith("code,status") and code in lines[1]
    assert admin.get("/api/v1/admin/export/users.csv").status_code == 404


def test_booking_and_lead_tables(admin):
    booking = book(admin, SERVICE).json()
    admin.post(
        "/api/v1/leads", json={"fullName": "Lead A", "phone": "0912345678", "consent": True}, headers=ORIGIN
    )
    admin.post(
        "/api/v1/contact",
        json={"channel": "phone", "phone": "0912345678", "message": "Xin gọi lại"},
        headers=ORIGIN,
    )

    res = admin.patch(f"/api/v1/admin/bookings/{booking['id']}", json={"status": "confirmed"}, headers=ORIGIN)
    assert res.json()["status"] == "confirmed"
    assert (
        admin.patch(
            "/api/v1/admin/bookings/khong-phai-uuid", json={"status": "done"}, headers=ORIGIN
        ).status_code
        == 404
    )
    assert admin.get("/api/v1/admin/bookings", params={"kind": "service"}).json()["total"] == 1

    leads = admin.get("/api/v1/admin/leads").json()
    assert leads["total"] == 2
    assert (
        admin.get("/api/v1/admin/leads", params={"kind": "contact"}).json()["items"][0]["payload"]["channel"]
        == "phone"
    )


def test_csv_escapes_formulas(admin):
    admin.post(
        "/api/v1/leads", json={"fullName": "=cmd()", "phone": "0912345678", "consent": True}, headers=ORIGIN
    )
    text = admin.get("/api/v1/admin/export/leads.csv").content.decode("utf-8-sig")
    assert "'=cmd()" in text


def test_vehicle_crud_and_public_catalog(admin, new_car):
    assert new_car["vehicle"]["variants"][0]["slug"] == "eco" and not new_car["inUse"]
    assert admin.post("/api/v1/admin/vehicles", json=NEW_CAR, headers=ORIGIN).status_code == 409

    # Sửa giá và thứ tự màu: GET /catalog trả đúng như admin lưu
    body = copy.deepcopy(NEW_CAR)
    body["variants"][0]["price"] = 690_000_000
    body["colors"].reverse()
    res = admin.put("/api/v1/admin/vehicles/vf-test", json=body, headers=ORIGIN)
    assert res.status_code == 200, res.text
    car = next(v for v in admin.get("/api/v1/catalog").json()["vehicles"] if v["slug"] == "vf-test")
    assert car["variants"][0]["price"] == 690_000_000
    assert [c["slug"] for c in car["colors"]] == ["do", "trang"]
    assert car["rangeStandard"] == "NEDC" and car["specs"] == {"battery": "60 kWh"}

    # Giá mới dùng ngay khi tính giá đặt cọc
    quote = admin.post(
        "/api/v1/orders/quote",
        json={"modelSlug": "vf-test", "variantSlug": "eco", "exteriorSlug": "do"},
        headers=ORIGIN,
    ).json()
    assert quote["price"]["total"] == 698_000_000

    # Ẩn xe: không còn trong danh mục công khai
    body["active"] = False
    admin.put("/api/v1/admin/vehicles/vf-test", json=body, headers=ORIGIN)
    assert "vf-test" not in {v["slug"] for v in admin.get("/api/v1/catalog").json()["vehicles"]}

    # Không đổi slug, không bỏ hết màu ngoại thất
    assert (
        admin.put("/api/v1/admin/vehicles/vf-test", json={**body, "slug": "vf-x"}, headers=ORIGIN).status_code
        == 400
    )
    bad = {**body, "colors": [{**NEW_CAR["colors"][0], "type": "interior"}]}
    res = admin.put("/api/v1/admin/vehicles/vf-test", json=bad, headers=ORIGIN)
    assert res.status_code == 400 and "exteriorRequired" in res.json()["error"]["fields"].values()


def test_cannot_delete_vehicle_or_variant_in_use(admin, new_car):
    signup(admin, "khach@example.com")
    order = create(
        admin, modelSlug="vf-test", variantSlug="plus", exteriorSlug="trang", interiorSlug=None, battery=None
    )
    assert order.status_code == 201, order.text
    admin.post(
        "/api/v1/auth/login", json={"email": "admin@example.com", "password": "Admin1234"}, headers=ORIGIN
    )

    assert admin.delete("/api/v1/admin/vehicles/vf-test", headers=ORIGIN).status_code == 409
    body = copy.deepcopy(NEW_CAR)
    body["variants"] = [body["variants"][0]]  # bỏ "plus" mà đơn đang dùng
    res = admin.put("/api/v1/admin/vehicles/vf-test", json=body, headers=ORIGIN)
    assert res.status_code == 409 and res.json()["error"]["fields"] == {"variants": "inUse"}
    # Bỏ màu chưa ai dùng thì được
    body = copy.deepcopy(NEW_CAR)
    body["colors"] = [body["colors"][0]]
    assert admin.put("/api/v1/admin/vehicles/vf-test", json=body, headers=ORIGIN).status_code == 200
    # Dọn: xoá đơn để fixture xoá được xe
    with db.engine.begin() as conn:
        conn.execute(text("DELETE FROM orders"))


def test_location_crud(admin):
    loc = {
        "slug": "showroom-thu-nghiem",
        "type": "showroom_car",
        "name": "Showroom thử nghiệm",
        "address": "1 Tràng Tiền",
        "provinceCode": "ha-noi",
        "lat": 21.02,
        "lng": 105.85,
        "phone": None,
        "openHours": "8:00 - 18:00",
    }
    assert (
        admin.post("/api/v1/admin/locations", json={**loc, "provinceCode": "xx"}, headers=ORIGIN).status_code
        == 400
    )
    assert admin.post("/api/v1/admin/locations", json=loc, headers=ORIGIN).status_code == 201
    res = admin.put(
        f"/api/v1/admin/locations/{loc['slug']}", json={**loc, "name": "Showroom mới"}, headers=ORIGIN
    )
    assert res.json()["name"] == "Showroom mới"
    page = admin.get("/api/v1/admin/locations", params={"q": "thu-nghiem"}).json()
    assert page["total"] == 1
    assert admin.delete(f"/api/v1/admin/locations/{loc['slug']}", headers=ORIGIN).status_code == 204


def test_voucher_crud(admin, session):
    v = {
        "code": "TEST50",
        "discount": 50,
        "type": "percent",
        "maxDiscount": 5_000_000,
        "validFrom": "2026-01-01T00:00:00Z",
        "validTo": "2027-01-01T00:00:00Z",
        "modelSlugs": ["vf-8"],
        "usageLimit": 10,
        "active": True,
    }
    assert (
        admin.post("/api/v1/admin/vouchers", json={**v, "discount": 150}, headers=ORIGIN).status_code == 400
    )
    assert (
        admin.post("/api/v1/admin/vouchers", json={**v, "modelSlugs": ["xe-la"]}, headers=ORIGIN).status_code
        == 400
    )
    assert admin.post("/api/v1/admin/vouchers", json=v, headers=ORIGIN).status_code == 201
    res = admin.put("/api/v1/admin/vouchers/TEST50", json={**v, "active": False}, headers=ORIGIN)
    assert res.json()["active"] is False
    assert "TEST50" in {x["code"] for x in admin.get("/api/v1/admin/vouchers").json()}
    assert admin.delete("/api/v1/admin/vouchers/TEST50", headers=ORIGIN).status_code == 204
    assert session.scalar(select(Voucher).where(Voucher.code == "TEST50")) is None


def test_settings_validation_and_save(admin):
    fees = admin.get("/api/v1/admin/settings/fees").json()
    assert fees["car"]["plateFee"]["areaI"] == 20_000_000
    original = copy.deepcopy(fees)

    fees["car"]["plateFee"]["areaI"] = 18_000_000
    assert admin.put("/api/v1/admin/settings/fees", json=fees, headers=ORIGIN).status_code == 200
    assert admin.get("/api/v1/catalog").json()["fees"]["car"]["plateFee"]["areaI"] == 18_000_000

    broken = copy.deepcopy(fees)
    broken["car"]["plateFee"]["areaI"] = -1
    res = admin.put("/api/v1/admin/settings/fees", json=broken, headers=ORIGIN)
    assert res.status_code == 400 and "car.plateFee.areaI" in res.json()["error"]["fields"]
    assert admin.put("/api/v1/admin/settings/xyz", json={}, headers=ORIGIN).status_code == 404

    admin.put("/api/v1/admin/settings/fees", json=original, headers=ORIGIN)
