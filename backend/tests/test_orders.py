"""Đặt cọc F-20 (SPEC §6.8, §6.12)."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, update

from app.models import Order, Voucher
from app.services.orders import new_order_code, next_status
from app.services.pricing import VoucherTerms, compute_price, voucher_discount
from tests.conftest import ORIGIN

SELECTION = {
    "modelSlug": "vf-8",
    "variantSlug": "plus",
    "exteriorSlug": "crimson-red",
    "interiorSlug": "be",
    "battery": "included",
}
ORDER = {
    **SELECTION,
    "fullName": "Nguyễn Văn A",
    "phone": "0912345678",
    "idNumber": "001203004567",
    "email": "a@example.com",
    "provinceCode": "ha-noi",
    "showroomSlug": "vinfast-ha-noi",
    "paymentMethod": "qr",
    "acceptTerms": True,
}


# --- Hàm thuần ---


def test_price_combinations():
    p = compute_price(variant_price=1_059_000_000, color_surcharge=12_000_000, battery_delta=0, voucher=None)
    assert (p.subtotal, p.discount, p.total) == (1_071_000_000, 0, 1_071_000_000)

    rental = compute_price(
        variant_price=898_000_000, color_surcharge=0, battery_delta=-200_000_000, voucher=None
    )
    assert rental.total == 698_000_000

    capped = voucher_discount(1_071_000_000, VoucherTerms("percent", 5, 20_000_000))
    assert capped == 20_000_000  # 5% = 53,55 triệu nhưng trần 20 triệu
    assert voucher_discount(100_000_000, VoucherTerms("percent", 5, None)) == 5_000_000
    assert voucher_discount(5_000_000, VoucherTerms("amount", 10_000_000)) == 5_000_000  # không âm


def test_order_code_and_transitions():
    now = datetime(2026, 12, 20, 18, 0, tzinfo=UTC)  # 01:00 ngày 21 giờ VN
    assert new_order_code(now, rand="K7Q2") == "VF261221-K7Q2"
    assert next_status("pending", "pay_success") == "paid"
    assert next_status("failed", "retry") == "pending"
    assert next_status("paid", "pay_success") is None
    assert next_status("cancelled", "retry") is None


# --- API ---


def signup(client: TestClient, email: str = "a@example.com") -> TestClient:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Nguyễn Văn A",
            "email": email,
            "password": "Matkhau123",
            "confirmPassword": "Matkhau123",
            "consent": True,
        },
        headers=ORIGIN,
    )
    assert res.status_code == 201, res.text
    return client


@pytest.fixture
def user(client, requires_db):
    return signup(client)


def create(client, **overrides):
    return client.post("/api/v1/orders", json={**ORDER, **overrides}, headers=ORIGIN)


def test_quote_is_public_and_computed_on_server(client, requires_db):
    res = client.post("/api/v1/orders/quote", json=SELECTION, headers=ORIGIN)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["price"]["total"] == 1_071_000_000 and body["depositAmount"] == 30_000_000


def test_selection_must_belong_to_model(client, requires_db):
    res = client.post(
        "/api/v1/orders/quote",
        json={**SELECTION, "variantSlug": "nope", "exteriorSlug": "nope"},
        headers=ORIGIN,
    )
    assert res.status_code == 400
    assert res.json()["error"]["fields"] == {"variantSlug": "invalidChoice", "exteriorSlug": "invalidChoice"}


def test_create_requires_login(client, requires_db):
    assert create(client).status_code == 401


def test_create_order_ignores_client_price(user, session):
    res = create(user, totalPrice=1, price={"total": 1})
    assert res.status_code == 400  # trường lạ bị từ chối (extra=forbid), không bao giờ được dùng

    res = create(user, voucherCode="vfdemo5")
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["status"] == "pending" and body["code"].startswith("VF")
    assert body["price"]["discount"] == 20_000_000 and body["totalPrice"] == 1_051_000_000
    assert body["idNumberMasked"] == "********4567" and body["showroom"]["slug"] == "vinfast-ha-noi"
    stored = session.scalar(select(Order).where(Order.code == body["code"]))
    assert stored.total_price == 1_051_000_000 and stored.voucher_code == "VFDEMO5"


def test_create_validates_showroom_terms_and_business(user):
    res = create(user, showroomSlug="xuong-dich-vu-vinfast-ha-noi")
    assert res.json()["error"]["fields"] == {"showroomSlug": "invalidChoice"}
    res = create(user, provinceCode="da-nang")  # showroom không ở tỉnh đã chọn
    assert res.json()["error"]["fields"] == {"showroomSlug": "invalidChoice"}
    res = create(user, acceptTerms=False, customerType="business")
    assert res.json()["error"]["fields"] == {
        "acceptTerms": "termsRequired",
        "companyName": "required",
        "taxCode": "required",
    }


def test_voucher_validate_and_errors(user, session):
    ok = user.post("/api/v1/vouchers/validate", json={**SELECTION, "code": "INTERN10M"}, headers=ORIGIN)
    assert ok.status_code == 200 and ok.json()["discount"] == 10_000_000

    bad = user.post("/api/v1/vouchers/validate", json={**SELECTION, "code": "KHONGCO"}, headers=ORIGIN)
    assert bad.json()["error"]["fields"] == {"voucherCode": "voucherInvalid"}

    session.execute(update(Voucher).where(Voucher.code == "INTERN10M").values(model_slugs=["vf-3"]))
    session.commit()
    try:
        res = user.post("/api/v1/vouchers/validate", json={**SELECTION, "code": "INTERN10M"}, headers=ORIGIN)
        assert res.json()["error"]["fields"] == {"voucherCode": "voucherNotApplicable"}
    finally:
        session.execute(update(Voucher).where(Voucher.code == "INTERN10M").values(model_slugs=[]))
        session.commit()


def test_voucher_exhausted(user, session):
    session.execute(update(Voucher).where(Voucher.code == "INTERN10M").values(used_count=99))
    session.commit()
    assert create(user, voucherCode="INTERN10M").status_code == 201
    res = create(user, voucherCode="INTERN10M")
    assert res.status_code == 400 and res.json()["error"]["fields"] == {"voucherCode": "voucherExhausted"}
    session.expire_all()
    assert session.get(Voucher, "INTERN10M").used_count == 100


def test_pay_once_then_409(user):
    code = create(user).json()["code"]
    paid = user.post(f"/api/v1/orders/{code}/mock-payment", json={"outcome": "success"}, headers=ORIGIN)
    assert paid.status_code == 200 and paid.json()["status"] == "paid" and paid.json()["paidAt"]
    again = user.post(f"/api/v1/orders/{code}/mock-payment", json={"outcome": "success"}, headers=ORIGIN)
    assert again.status_code == 409 and again.json()["error"]["code"] == "orderNotPending"


def test_failed_then_retry_then_paid(user):
    code = create(user).json()["code"]
    failed = user.post(f"/api/v1/orders/{code}/mock-payment", json={"outcome": "failure"}, headers=ORIGIN)
    assert failed.json()["status"] == "failed"
    retried = user.post(f"/api/v1/orders/{code}/retry", headers=ORIGIN)
    assert retried.status_code == 200 and retried.json()["status"] == "pending"
    assert user.post(f"/api/v1/orders/{code}/retry", headers=ORIGIN).status_code == 409


def test_expired_order_is_cancelled_and_voucher_released(user, session):
    code = create(user, voucherCode="INTERN10M").json()["code"]
    session.execute(
        update(Order).where(Order.code == code).values(expires_at=datetime.now(UTC) - timedelta(minutes=1))
    )
    session.commit()
    res = user.post(f"/api/v1/orders/{code}/mock-payment", json={"outcome": "success"}, headers=ORIGIN)
    assert res.status_code == 409
    assert user.get(f"/api/v1/orders/{code}").json()["status"] == "cancelled"
    session.expire_all()
    assert session.get(Voucher, "INTERN10M").used_count == 0


def test_other_users_order_is_404(app, user):
    code = create(user).json()["code"]
    with TestClient(app) as other:
        signup(other, "b@example.com")
        assert other.get(f"/api/v1/orders/{code}").status_code == 404
        res = other.post(f"/api/v1/orders/{code}/mock-payment", json={"outcome": "success"}, headers=ORIGIN)
        assert res.status_code == 404
        assert other.get("/api/v1/orders").json() == []
    assert len(user.get("/api/v1/orders").json()) == 1
