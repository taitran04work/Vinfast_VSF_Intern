"""Seed dữ liệu (SPEC §6.10): `uv run python -m app.seed`.

Chạy lại bao nhiêu lần cũng được (upsert):
- danh mục từ data/catalog/*.json (id sinh ổn định từ slug, nên khoá ngoại của đơn cũ vẫn đúng);
- voucher demo;
- tài khoản demo/admin nếu có SEED_DEMO_PASSWORD / SEED_ADMIN_PASSWORD.

Bản ghi danh mục bị xoá khỏi JSON: xe bị đặt active=false (đơn cũ còn tham chiếu); địa điểm bị xoá khỏi DB
trừ khi đơn, lịch hẹn hoặc yêu cầu hỗ trợ còn tham chiếu (vd. thay trạm sạc minh hoạ bằng dữ liệu OSM).
"""

import logging
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import delete, exists, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.catalog import Catalog, load_catalog
from app.config import get_settings
from app.db import SessionLocal
from app.models import (
    BatteryOption,
    Booking,
    Color,
    Location,
    Order,
    Province,
    SupportTicket,
    User,
    Variant,
    VehicleModel,
    Voucher,
    catalog_id,
)
from app.security import hash_password

log = logging.getLogger("app.seed")

DEMO_VOUCHERS: list[dict[str, Any]] = [
    {
        "code": "VFDEMO5",
        "discount": 5,
        "type": "percent",
        "max_discount": 20_000_000,
        "valid_from": datetime(2026, 1, 1, tzinfo=UTC),
        "valid_to": datetime(2027, 12, 31, 23, 59, tzinfo=UTC),
        "model_slugs": [],
        "usage_limit": None,
        "active": True,
    },
    {
        "code": "INTERN10M",
        "discount": 10_000_000,
        "type": "amount",
        "max_discount": None,
        "valid_from": datetime(2026, 1, 1, tzinfo=UTC),
        "valid_to": datetime(2027, 12, 31, 23, 59, tzinfo=UTC),
        "model_slugs": [],
        "usage_limit": 100,
        "active": True,
    },
]


def _upsert(session: Session, model: type, rows: list[dict[str, Any]], key: list[str]) -> None:
    if not rows:
        return
    stmt = insert(model).values(rows)
    updates = {c: stmt.excluded[c] for c in rows[0] if c not in key}
    session.execute(stmt.on_conflict_do_update(index_elements=key, set_=updates))


def seed_catalog(session: Session, cat: Catalog) -> None:
    _upsert(
        session,
        Province,
        [p.model_dump(include={"code", "name", "lat", "lng"}) for p in cat.provinces],
        ["code"],
    )

    models, variants, colors, batteries = [], [], [], []
    for v in cat.vehicles:
        mid = catalog_id("model", v.slug)
        specs = dict(v.specs)
        specs.update(
            {k: val for k, val in (("seatsLabel", v.seats_label), ("rangeStandard", v.range_standard)) if val}
        )
        models.append(
            {
                "id": mid,
                "slug": v.slug,
                "name": v.name,
                "type": v.type,
                "group": v.group,
                "segment": v.segment,
                "seats": v.seats,
                "range_km": v.range_km,
                "base_price": v.base_price,
                "deposit_amount": v.deposit_amount,
                "image": v.image,
                "specs": specs,
                "order": v.order,
                "active": v.active,
            }
        )
        variants += [
            {
                "id": catalog_id("variant", v.slug, x.slug),
                "model_id": mid,
                "slug": x.slug,
                "name": x.name,
                "price": x.price,
            }
            for x in v.variants
        ]
        colors += [
            {
                "id": catalog_id("color", v.slug, c.type, c.slug),
                "model_id": mid,
                "slug": c.slug,
                "name": c.name,
                "hex": c.hex,
                "tier": c.tier,
                "surcharge": c.surcharge,
                "type": c.type,
            }
            for c in v.colors
        ]
        batteries += [
            {
                "id": catalog_id("battery", v.slug, b.kind),
                "model_id": mid,
                "kind": b.kind,
                "price_delta": b.price_delta,
            }
            for b in v.battery_options
        ]

    # Xe không còn trong JSON: ẩn đi, không xoá
    session.execute(
        update(VehicleModel)
        .where(VehicleModel.slug.not_in([v.slug for v in cat.vehicles]))
        .values(active=False)
    )
    _upsert(session, VehicleModel, models, ["id"])
    _upsert(session, Variant, variants, ["id"])
    _upsert(session, Color, colors, ["id"])
    _upsert(session, BatteryOption, batteries, ["id"])

    locations = [{"id": catalog_id("location", loc.slug), **loc.model_dump()} for loc in cat.locations]
    session.execute(
        delete(Location).where(
            Location.id.not_in([loc["id"] for loc in locations]),
            ~exists().where(Order.showroom_id == Location.id),
            ~exists().where(Booking.location_id == Location.id),
            ~exists().where(SupportTicket.location_id == Location.id),
        )
    )
    _upsert(session, Location, locations, ["id"])


def seed_vouchers(session: Session) -> None:
    # Không ghi đè used_count: chỉ cập nhật cấu hình voucher
    _upsert(session, Voucher, DEMO_VOUCHERS, ["code"])


def seed_users(session: Session) -> list[str]:
    settings = get_settings()
    accounts = [
        ("demo@example.com", "Khách Demo", "user", settings.seed_demo_password),
        ("admin@example.com", "Quản trị viên", "admin", settings.seed_admin_password),
    ]
    created = []
    for email, name, role, password in accounts:
        if not password:
            continue
        stmt = insert(User).values(name=name, email=email, role=role, password_hash=hash_password(password))
        # Đã có thì giữ nguyên (không đổi mật khẩu người dùng đã đổi)
        session.execute(stmt.on_conflict_do_nothing(index_elements=["email"]))
        created.append(email)
    return created


def run() -> None:
    cat = load_catalog()
    with SessionLocal.begin() as session:
        seed_catalog(session, cat)
        seed_vouchers(session)
        users = seed_users(session)
    log.info(
        "seed xong: %d xe, %d tỉnh, %d địa điểm, %d voucher, tài khoản: %s",
        len(cat.vehicles),
        len(cat.provinces),
        len(cat.locations),
        len(DEMO_VOUCHERS),
        ", ".join(users) or "không tạo (thiếu SEED_*_PASSWORD)",
    )


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
    run()
