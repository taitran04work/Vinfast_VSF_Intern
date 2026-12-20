"""Quản trị danh mục (F-50): xe (kèm phiên bản, màu, pin), địa điểm, voucher, biểu phí và gói vay.

DB là nguồn chuẩn (xem app/seed.py). Bản ghi đã có đơn hoặc lịch hẹn tham chiếu thì không xoá được (409 inUse):
xe thì ẩn đi (active=false), phiên bản / màu thì giữ lại. Sau khi lưu, trang admin gọi /api/revalidate của Next.js
để trang công khai lấy dữ liệu mới.
"""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Response
from pydantic import ValidationError
from sqlalchemy import delete, exists, func, or_, select
from sqlalchemy.orm import Session

from app.catalog import SETTINGS_MODELS
from app.db import get_db
from app.deps import require_admin
from app.errors import ApiError
from app.models import (
    BatteryOption,
    Booking,
    CatalogSetting,
    Color,
    Location,
    Order,
    Province,
    Variant,
    VehicleModel,
    Voucher,
    catalog_id,
)
from app.models.catalog import LOCATION_TYPES
from app.schemas.admin import (
    PAGE_SIZE,
    LocationIn,
    LocationPage,
    VehicleAdminOut,
    VehicleIn,
    VoucherIn,
    VoucherOut,
)
from app.services.catalog import (
    battery_in_use,
    color_in_use,
    get_setting,
    load_vehicles,
    location_in_use,
    location_json,
    location_row,
    model_in_use,
    upsert,
    variant_in_use,
    vehicle_json,
    write_vehicles,
)

router = APIRouter(prefix="/admin", tags=["admin-catalog"], dependencies=[Depends(require_admin)])


def _invalid(fields: dict[str, str]) -> ApiError:
    return ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", fields)


def _in_use(fields: dict[str, str]) -> ApiError:
    return ApiError(409, "inUse", "Đang được đơn hoặc lịch hẹn tham chiếu", fields)


# --- Xe ---


def _vehicle_out(db: Session, m: VehicleModel) -> VehicleAdminOut:
    return VehicleAdminOut(vehicle=vehicle_json(m), in_use=model_in_use(db, m.id))


def _find_vehicle(db: Session, slug: str) -> VehicleModel:
    model = db.scalar(select(VehicleModel).where(VehicleModel.slug == slug))
    if model is None:
        raise ApiError(404, "notFound", "Không tìm thấy")
    return model


@router.get("/vehicles", response_model=list[VehicleAdminOut])
def list_vehicles(db: Session = Depends(get_db)) -> list[VehicleAdminOut]:
    used = set(db.scalars(select(Order.model_id).distinct())) | set(
        db.scalars(select(Booking.model_id).distinct())
    )
    return [VehicleAdminOut(vehicle=vehicle_json(m), in_use=m.id in used) for m in load_vehicles(db)]


@router.post("/vehicles", response_model=VehicleAdminOut, status_code=201)
def create_vehicle(body: VehicleIn, db: Session = Depends(get_db)) -> VehicleAdminOut:
    if db.scalar(select(exists().where(VehicleModel.slug == body.slug))):
        raise ApiError(409, "slugTaken", "Mã đã tồn tại", {"slug": "slugTaken"})
    write_vehicles(db, [body])
    db.commit()
    return _vehicle_out(db, _find_vehicle(db, body.slug))


@router.put("/vehicles/{slug}", response_model=VehicleAdminOut)
def update_vehicle(slug: str, body: VehicleIn, db: Session = Depends(get_db)) -> VehicleAdminOut:
    """Thay toàn bộ xe kèm phiên bản, màu, pin. Đổi slug không được (đơn cũ và đường dẫn trang dùng slug)."""
    model = _find_vehicle(db, slug)
    if body.slug != slug:
        raise _invalid({"slug": "slugImmutable"})

    keep = {
        "variants": {catalog_id("variant", slug, x.slug) for x in body.variants},
        "colors": {catalog_id("color", slug, c.type, c.slug) for c in body.colors},
        "batteries": {catalog_id("battery", slug, b.kind) for b in body.battery_options},
    }
    removed: list[tuple[str, Any, Any]] = (
        [("variants", v, variant_in_use) for v in model.variants if v.id not in keep["variants"]]
        + [("colors", c, color_in_use) for c in model.colors if c.id not in keep["colors"]]
        + [
            ("batteryOptions", b, battery_in_use)
            for b in model.battery_options
            if b.id not in keep["batteries"]
        ]
    )
    blocked = {field: "inUse" for field, row, in_use in removed if in_use(db, row.id)}
    if blocked:
        raise _in_use(blocked)
    for _, row, _ in removed:
        db.delete(row)
    db.flush()
    write_vehicles(db, [body])
    db.commit()
    db.expire_all()
    return _vehicle_out(db, _find_vehicle(db, slug))


@router.delete("/vehicles/{slug}", status_code=204)
def delete_vehicle(slug: str, db: Session = Depends(get_db)) -> Response:
    model = _find_vehicle(db, slug)
    if model_in_use(db, model.id):
        raise _in_use({"slug": "inUse"})
    for table in (Variant, Color, BatteryOption):
        db.execute(delete(table).where(table.model_id == model.id))
    db.delete(model)
    db.commit()
    return Response(status_code=204)


# --- Địa điểm ---


@router.get("/locations", response_model=LocationPage)
def list_locations(
    db: Session = Depends(get_db),
    page: Annotated[int, Query(ge=1, le=10_000)] = 1,
    q: Annotated[str | None, Query(max_length=100)] = None,
    type: Annotated[str | None, Query(max_length=24)] = None,  # noqa: A002
    province: Annotated[str | None, Query(max_length=40)] = None,
) -> LocationPage:
    stmt = select(Location)
    if type:
        stmt = stmt.where(Location.type == type)
    if province:
        stmt = stmt.where(Location.province_code == province)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(Location.name.ilike(pattern), Location.address.ilike(pattern), Location.slug.ilike(pattern))
        )
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.order_by(Location.province_code, Location.name).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE)
    )
    return LocationPage(
        total=total, page=page, page_size=PAGE_SIZE, items=[location_json(loc) for loc in rows]
    )


def _check_location(db: Session, body: LocationIn) -> None:
    if db.get(Province, body.province_code) is None:
        raise _invalid({"provinceCode": "invalidChoice"})
    if body.type not in LOCATION_TYPES:
        raise _invalid({"type": "invalidChoice"})


@router.post("/locations", status_code=201)
def create_location(body: LocationIn, db: Session = Depends(get_db)) -> dict[str, Any]:
    _check_location(db, body)
    if db.scalar(select(exists().where(Location.slug == body.slug))):
        raise ApiError(409, "slugTaken", "Mã đã tồn tại", {"slug": "slugTaken"})
    row = location_row(body)
    db.add(Location(**row))
    db.commit()
    return location_json(db.get(Location, row["id"]))  # type: ignore[arg-type]


@router.put("/locations/{slug}")
def update_location(slug: str, body: LocationIn, db: Session = Depends(get_db)) -> dict[str, Any]:
    location = db.scalar(select(Location).where(Location.slug == slug))
    if location is None:
        raise ApiError(404, "notFound", "Không tìm thấy")
    if body.slug != slug:
        raise _invalid({"slug": "slugImmutable"})
    _check_location(db, body)
    for key, value in body.model_dump(exclude={"slug"}).items():
        setattr(location, key, value)
    db.commit()
    return location_json(location)


@router.delete("/locations/{slug}", status_code=204)
def delete_location(slug: str, db: Session = Depends(get_db)) -> Response:
    location = db.scalar(select(Location).where(Location.slug == slug))
    if location is None:
        raise ApiError(404, "notFound", "Không tìm thấy")
    if location_in_use(db, location.id):
        raise _in_use({"slug": "inUse"})
    db.delete(location)
    db.commit()
    return Response(status_code=204)


# --- Voucher ---


@router.get("/vouchers", response_model=list[VoucherOut])
def list_vouchers(db: Session = Depends(get_db)) -> list[Voucher]:
    return list(db.scalars(select(Voucher).order_by(Voucher.valid_to.desc(), Voucher.code)))


def _check_voucher(db: Session, body: VoucherIn) -> None:
    unknown = set(body.model_slugs) - set(db.scalars(select(VehicleModel.slug)))
    if unknown:
        raise _invalid({"modelSlugs": "invalidChoice"})


@router.post("/vouchers", response_model=VoucherOut, status_code=201)
def create_voucher(body: VoucherIn, db: Session = Depends(get_db)) -> Voucher:
    _check_voucher(db, body)
    if db.get(Voucher, body.code) is not None:
        raise ApiError(409, "slugTaken", "Mã đã tồn tại", {"code": "slugTaken"})
    voucher = Voucher(**body.model_dump(), used_count=0)
    db.add(voucher)
    db.commit()
    db.refresh(voucher)
    return voucher


@router.put("/vouchers/{code}", response_model=VoucherOut)
def update_voucher(code: str, body: VoucherIn, db: Session = Depends(get_db)) -> Voucher:
    voucher = db.get(Voucher, code)
    if voucher is None:
        raise ApiError(404, "notFound", "Không tìm thấy")
    if body.code != code:
        raise _invalid({"code": "slugImmutable"})
    _check_voucher(db, body)
    if body.usage_limit is not None and body.usage_limit < voucher.used_count:
        raise _invalid({"usageLimit": "belowUsed"})
    for key, value in body.model_dump(exclude={"code"}).items():
        setattr(voucher, key, value)
    db.commit()
    db.refresh(voucher)
    return voucher


@router.delete("/vouchers/{code}", status_code=204)
def delete_voucher(code: str, db: Session = Depends(get_db)) -> Response:
    voucher = db.get(Voucher, code)
    if voucher is None:
        raise ApiError(404, "notFound", "Không tìm thấy")
    if db.scalar(select(exists().where(Order.voucher_code == code))):
        raise _in_use({"code": "inUse"})
    db.delete(voucher)
    db.commit()
    return Response(status_code=204)


# --- Biểu phí lăn bánh, gói vay ---


def _setting_model(key: str) -> Any:
    if key not in SETTINGS_MODELS:
        raise ApiError(404, "notFound", "Không tìm thấy")
    return SETTINGS_MODELS[key]


@router.get("/settings/{key}")
def read_setting(key: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    _setting_model(key)
    return get_setting(db, key) or {}


@router.put("/settings/{key}")
def write_setting(key: str, body: dict[str, Any], db: Session = Depends(get_db)) -> dict[str, Any]:
    """Thay cả tài liệu. Kiểm tra theo cấu trúc mà công cụ dự toán ở Next.js dùng (FeeConfig / LoanConfig)."""
    model = _setting_model(key)
    try:
        data = model.model_validate(body).model_dump(exclude_none=True)
    except ValidationError as exc:
        fields = {".".join(str(p) for p in e["loc"]) or "_body": e["msg"] for e in exc.errors()[:10]}
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", fields) from None
    upsert(db, CatalogSetting, [{"key": key, "data": data}], ["key"])
    db.commit()
    return data
