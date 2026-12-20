"""Showroom, xưởng dịch vụ, trạm sạc cho bản đồ (F-23). Công khai, dữ liệu danh mục nên cho cache 1 giờ."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.errors import ApiError
from app.models import Location
from app.models.catalog import LOCATION_TYPES
from app.schemas.common import ApiOut

router = APIRouter(prefix="/locations", tags=["locations"])


class LocationOut(ApiOut):
    slug: str
    type: str
    name: str
    address: str
    province_code: str
    ward_code: str | None
    lat: float
    lng: float
    phone: str | None
    open_hours: str | None


def _bbox(raw: str) -> tuple[float, float, float, float]:
    """`minLng,minLat,maxLng,maxLat` như thứ tự của Leaflet `toBBoxString()`."""
    try:
        min_lng, min_lat, max_lng, max_lat = (float(p) for p in raw.split(","))
    except ValueError:
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", {"bbox": "bboxInvalid"}) from None
    if min_lng > max_lng or min_lat > max_lat:
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", {"bbox": "bboxInvalid"})
    return min_lng, min_lat, max_lng, max_lat


@router.get("", response_model=list[LocationOut])
def list_locations(
    response: Response,
    db: Annotated[Session, Depends(get_db)],
    type: Annotated[list[str], Query(description="Lặp lại hoặc ngăn bằng dấu phẩy")] = [],  # noqa: A002, B006
    province: Annotated[str | None, Query(max_length=40)] = None,
    ward: Annotated[str | None, Query(max_length=40)] = None,
    q: Annotated[str | None, Query(max_length=100)] = None,
    bbox: Annotated[str | None, Query(max_length=100)] = None,
) -> list[Location]:
    types = {t for raw in type for t in raw.split(",") if t}
    if types - set(LOCATION_TYPES):
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", {"type": "invalidChoice"})

    stmt = select(Location)
    if types:
        stmt = stmt.where(Location.type.in_(types))
    if province:
        stmt = stmt.where(Location.province_code == province)
    if ward:
        stmt = stmt.where(Location.ward_code == ward)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Location.name.ilike(pattern), Location.address.ilike(pattern)))
    if bbox:
        min_lng, min_lat, max_lng, max_lat = _bbox(bbox)
        stmt = stmt.where(Location.lng.between(min_lng, max_lng), Location.lat.between(min_lat, max_lat))

    response.headers["Cache-Control"] = "public, max-age=3600"
    return list(db.scalars(stmt.order_by(Location.province_code, Location.name)))
