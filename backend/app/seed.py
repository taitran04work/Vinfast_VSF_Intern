"""Seed dữ liệu (SPEC §6.10): `uv run python -m app.seed`.

Chạy lại bao nhiêu lần cũng được:
- danh mục từ data/catalog/*.json: chỉ đồng bộ toàn bộ ở lần đầu (catalog_settings còn trống) hoặc khi chạy
  `python -m app.seed --reset-catalog`. Sau đó DB là nguồn chuẩn, admin sửa qua /admin/* (F-50); seed không
  ghi đè. Id sinh ổn định từ slug nên khoá ngoại của đơn cũ vẫn đúng;
- voucher demo (upsert cấu hình, giữ used_count);
- tài khoản demo/admin nếu có SEED_DEMO_PASSWORD / SEED_ADMIN_PASSWORD.

Khi đồng bộ toàn bộ: xe không còn trong JSON bị đặt active=false (đơn cũ còn tham chiếu); địa điểm không còn
trong JSON bị xoá trừ khi đơn, lịch hẹn hoặc yêu cầu hỗ trợ còn tham chiếu.
"""

import logging
import sys
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.catalog import Catalog, load_catalog
from app.config import get_settings
from app.db import SessionLocal
from app.models import CatalogSetting, Location, Province, User, VehicleModel, Voucher
from app.security import hash_password
from app.services.catalog import delete_unused_locations, location_row, upsert, write_vehicles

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


def seed_catalog(session: Session, cat: Catalog, *, reset: bool = False) -> bool:
    """Ghi danh mục từ JSON. Trả True nếu đã đồng bộ toàn bộ.

    DB là nguồn chuẩn sau lần đồng bộ đầu (admin sửa qua /admin/*). Chỉ đồng bộ toàn bộ khi `reset` hoặc khi
    bảng catalog_settings còn trống (DB mới, hoặc DB cũ từ trước khi có admin). Các lần sau chỉ thêm biểu phí /
    gói vay nếu còn thiếu, không đụng bản admin đã sửa.
    """
    full = reset or session.scalar(select(func.count()).select_from(CatalogSetting)) == 0
    upsert(
        session,
        Province,
        [p.model_dump(include={"code", "name", "lat", "lng"}) for p in cat.provinces],
        ["code"],
    )

    settings = [
        {"key": "fees", "data": cat.fees.model_dump()},
        {"key": "loans", "data": cat.loans.model_dump()},
    ]
    if full:
        upsert(session, CatalogSetting, settings, ["key"])
    else:
        session.execute(
            insert(CatalogSetting).values(settings).on_conflict_do_nothing(index_elements=["key"])
        )
        return False

    # Xe không còn trong JSON: ẩn đi, không xoá (đơn cũ còn tham chiếu)
    session.execute(
        update(VehicleModel)
        .where(VehicleModel.slug.not_in([v.slug for v in cat.vehicles]))
        .values(active=False)
    )
    write_vehicles(session, cat.vehicles)

    locations = [location_row(loc) for loc in cat.locations]
    delete_unused_locations(session, [loc["id"] for loc in locations])
    upsert(session, Location, locations, ["id"])
    return True


def seed_vouchers(session: Session) -> None:
    # Không ghi đè used_count: chỉ cập nhật cấu hình voucher
    upsert(session, Voucher, DEMO_VOUCHERS, ["code"])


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


def run(*, reset: bool = False) -> None:
    cat = load_catalog()
    with SessionLocal.begin() as session:
        synced = seed_catalog(session, cat, reset=reset)
        seed_vouchers(session)
        users = seed_users(session)
    log.info(
        "seed xong: danh mục %s, %d voucher demo, tài khoản: %s",
        f"đồng bộ từ JSON ({len(cat.vehicles)} xe, {len(cat.locations)} địa điểm)"
        if synced
        else "giữ nguyên bản trong DB (thêm --reset-catalog để ghi đè từ JSON)",
        len(DEMO_VOUCHERS),
        ", ".join(users) or "không tạo (thiếu SEED_*_PASSWORD)",
    )


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
    run(reset="--reset-catalog" in sys.argv[1:])
