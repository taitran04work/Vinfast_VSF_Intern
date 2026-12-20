import json

import pytest
from pydantic import ValidationError
from sqlalchemy import func, select

from app.catalog import load_catalog
from app.config import get_settings
from app.models import Color, Location, User, Variant, VehicleModel, Voucher, catalog_id
from app.security import verify_password
from app.seed import seed_catalog, seed_users, seed_vouchers


def test_repo_catalog_is_valid():
    cat = load_catalog()
    assert len(cat.vehicles) >= 40
    assert len(cat.provinces) == 34
    # Mỗi tỉnh có ít nhất 1 showroom ô tô (đặt cọc F-20) và 1 xưởng dịch vụ ô tô (F-22)
    for p in cat.provinces:
        types = {loc.type for loc in cat.locations if loc.province_code == p.code}
        assert {"showroom_car", "service_car"} <= types, p.code


def test_catalog_rejects_broken_reference(tmp_path):
    src = get_settings().catalog_dir
    for name in ("vehicles", "provinces", "locations", "fees", "loans"):
        (tmp_path / f"{name}.json").write_text(
            (src / f"{name}.json").read_text(encoding="utf-8"), encoding="utf-8"
        )
    data = json.loads((tmp_path / "locations.json").read_text(encoding="utf-8"))
    data["items"][0]["provinceCode"] = "khong-ton-tai"
    (tmp_path / "locations.json").write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(ValidationError, match="khong-ton-tai"):
        load_catalog(tmp_path)


def test_seed_is_idempotent(session):
    cat = load_catalog()
    before = session.scalar(select(func.count()).select_from(Color))
    seed_catalog(session, cat)
    seed_vouchers(session)
    seed_users(session)
    seed_users(session)
    session.commit()

    assert session.scalar(select(func.count()).select_from(VehicleModel)) == len(cat.vehicles)
    assert session.scalar(select(func.count()).select_from(Location)) == len(cat.locations)
    assert session.scalar(select(func.count()).select_from(Color)) == before
    assert session.scalar(select(func.count()).select_from(User)) == 2

    admin = session.scalar(select(User).where(User.email == "admin@example.com"))
    assert admin.role == "admin" and verify_password("Admin1234", admin.password_hash)


def test_catalog_ids_are_stable(session):
    vf8 = session.get(VehicleModel, catalog_id("model", "vf-8"))
    assert vf8 is not None and vf8.slug == "vf-8"
    plus = session.get(Variant, catalog_id("variant", "vf-8", "plus"))
    assert plus is not None and plus.model_id == vf8.id
    assert {c.tier for c in vf8.colors if c.type == "exterior"} == {"basic", "premium"}


def test_demo_vouchers(session):
    v = session.get(Voucher, "VFDEMO5")
    assert v.type == "percent" and v.max_discount == 20_000_000 and v.used_count == 0
