"""Chuyển danh mục giữa dạng JSON (data/catalog, GET /catalog, admin) và bảng DB.

Một mẫu xe ở dạng JSON gồm cả phiên bản, màu, pin (CatalogVehicle). Ghi xuống DB thì tách thành 4 bảng, id sinh
ổn định từ slug (catalog_id) nên khoá ngoại của đơn cũ không đổi. `seatsLabel`, `rangeStandard` nằm trong cột
specs (JSON) để không phải thêm cột.
"""

from typing import Any

from sqlalchemy import delete, exists, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.catalog import CatalogLocation, CatalogVehicle
from app.models import (
    BatteryOption,
    Booking,
    CatalogSetting,
    Color,
    Location,
    Order,
    SupportTicket,
    Variant,
    VehicleModel,
    catalog_id,
)

SPEC_EXTRAS = (("seats_label", "seatsLabel"), ("range_standard", "rangeStandard"))


def upsert(session: Session, model: type, rows: list[dict[str, Any]], key: list[str]) -> None:
    if not rows:
        return
    stmt = insert(model).values(rows)
    updates = {c: stmt.excluded[c] for c in rows[0] if c not in key}
    session.execute(stmt.on_conflict_do_update(index_elements=key, set_=updates))


def vehicle_rows(v: CatalogVehicle) -> dict[str, list[dict[str, Any]]]:
    mid = catalog_id("model", v.slug)
    specs = dict(v.specs)
    for attr, key in SPEC_EXTRAS:
        specs.pop(key, None)
        if getattr(v, attr):
            specs[key] = getattr(v, attr)
    return {
        "models": [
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
        ],
        "variants": [
            {
                "id": catalog_id("variant", v.slug, x.slug),
                "model_id": mid,
                "slug": x.slug,
                "name": x.name,
                "price": x.price,
                "position": i,
            }
            for i, x in enumerate(v.variants)
        ],
        "colors": [
            {
                "id": catalog_id("color", v.slug, c.type, c.slug),
                "model_id": mid,
                "slug": c.slug,
                "name": c.name,
                "hex": c.hex,
                "tier": c.tier,
                "surcharge": c.surcharge,
                "type": c.type,
                "position": i,
            }
            for i, c in enumerate(v.colors)
        ],
        "batteries": [
            {
                "id": catalog_id("battery", v.slug, b.kind),
                "model_id": mid,
                "kind": b.kind,
                "price_delta": b.price_delta,
            }
            for b in v.battery_options
        ],
    }


def write_vehicles(session: Session, vehicles: list[CatalogVehicle]) -> None:
    rows: dict[str, list[dict[str, Any]]] = {"models": [], "variants": [], "colors": [], "batteries": []}
    for v in vehicles:
        for k, items in vehicle_rows(v).items():
            rows[k] += items
    upsert(session, VehicleModel, rows["models"], ["id"])
    upsert(session, Variant, rows["variants"], ["id"])
    upsert(session, Color, rows["colors"], ["id"])
    upsert(session, BatteryOption, rows["batteries"], ["id"])


def location_row(loc: CatalogLocation) -> dict[str, Any]:
    return {"id": catalog_id("location", loc.slug), **loc.model_dump()}


# --- Kiểm tra tham chiếu trước khi xoá ---


def variant_in_use(session: Session, variant_id: Any) -> bool:
    return bool(session.scalar(select(exists().where(Order.variant_id == variant_id))))


def color_in_use(session: Session, color_id: Any) -> bool:
    return bool(
        session.scalar(
            select(exists().where((Order.ext_color_id == color_id) | (Order.int_color_id == color_id)))
        )
    )


def battery_in_use(session: Session, battery_id: Any) -> bool:
    return bool(session.scalar(select(exists().where(Order.battery_option_id == battery_id))))


def model_in_use(session: Session, model_id: Any) -> bool:
    return bool(
        session.scalar(
            select(exists().where(Order.model_id == model_id) | exists().where(Booking.model_id == model_id))
        )
    )


def location_in_use(session: Session, location_id: Any) -> bool:
    return bool(
        session.scalar(
            select(
                exists().where(Order.showroom_id == location_id)
                | exists().where(Booking.location_id == location_id)
                | exists().where(SupportTicket.location_id == location_id)
            )
        )
    )


def delete_unused_locations(session: Session, keep_ids: list[Any]) -> None:
    """Xoá địa điểm không có trong keep_ids, trừ điểm đơn, lịch hẹn, yêu cầu hỗ trợ còn tham chiếu."""
    session.execute(
        delete(Location).where(
            Location.id.not_in(keep_ids),
            ~exists().where(Order.showroom_id == Location.id),
            ~exists().where(Booking.location_id == Location.id),
            ~exists().where(SupportTicket.location_id == Location.id),
        )
    )


# --- DB -> JSON (cùng dạng file data/catalog) ---


def vehicle_json(m: VehicleModel) -> dict[str, Any]:
    specs = dict(m.specs or {})
    extras = {key: specs.pop(key, None) for _, key in SPEC_EXTRAS}
    return {
        "slug": m.slug,
        "name": m.name,
        "type": m.type,
        "group": m.group,
        "segment": m.segment,
        "seats": m.seats,
        "seatsLabel": extras["seatsLabel"],
        "rangeKm": m.range_km,
        "rangeStandard": extras["rangeStandard"],
        "basePrice": m.base_price,
        "depositAmount": m.deposit_amount,
        "image": m.image,
        "order": m.order,
        "active": m.active,
        "variants": [{"slug": x.slug, "name": x.name, "price": x.price} for x in m.variants],
        "colors": [
            {
                "slug": c.slug,
                "name": c.name,
                "hex": c.hex,
                "tier": c.tier,
                "surcharge": c.surcharge,
                "type": c.type,
            }
            for c in m.colors
        ],
        "batteryOptions": [{"kind": b.kind, "priceDelta": b.price_delta} for b in m.battery_options],
        "specs": specs,
    }


def location_json(loc: Location) -> dict[str, Any]:
    return {
        "slug": loc.slug,
        "type": loc.type,
        "name": loc.name,
        "address": loc.address,
        "provinceCode": loc.province_code,
        "wardCode": loc.ward_code,
        "lat": loc.lat,
        "lng": loc.lng,
        "phone": loc.phone,
        "openHours": loc.open_hours,
    }


def load_vehicles(session: Session, *, active_only: bool = False) -> list[VehicleModel]:
    stmt = select(VehicleModel).order_by(VehicleModel.order, VehicleModel.name)
    if active_only:
        stmt = stmt.where(VehicleModel.active)
    return list(session.scalars(stmt))


def get_setting(session: Session, key: str) -> dict[str, Any] | None:
    row = session.get(CatalogSetting, key)
    return row.data if row else None


def catalog_json(session: Session) -> dict[str, Any]:
    """Danh mục admin sửa được, cho Next.js (GET /catalog). Tỉnh/thành không sửa qua admin: Next đọc từ JSON."""
    return {
        "vehicles": [vehicle_json(m) for m in load_vehicles(session, active_only=True)],
        "locations": [
            location_json(loc) for loc in session.scalars(select(Location).order_by(Location.slug))
        ],
        "fees": get_setting(session, "fees"),
        "loans": get_setting(session, "loans"),
    }
