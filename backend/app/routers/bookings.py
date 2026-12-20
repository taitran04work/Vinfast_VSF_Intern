"""Đặt lịch lái thử (F-21) và dịch vụ (F-22). Không bắt buộc đăng nhập; có phiên thì gắn user_id (SPEC §6.8)."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import current_user, optional_user
from app.errors import ApiError
from app.models import Booking, Location, Province, User, VehicleModel
from app.ratelimit import rate_limit
from app.schemas.bookings import BookingIn, BookingOut, ServiceIn, TestDriveIn
from app.services.bookings import booking_config
from app.services.marketing import subscribe

router = APIRouter(prefix="/bookings", tags=["bookings"])

SERVICE_LOCATION_TYPES = {"service_car", "service_car_partner", "service_bus", "service_scooter"}


def _invalid(fields: dict[str, str]) -> ApiError:
    return ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", fields)


@router.post(
    "",
    response_model=BookingOut,
    status_code=201,
    dependencies=[Depends(rate_limit("public_form", 5, 600))],
)
def create_booking(
    body: BookingIn, user: User | None = Depends(optional_user), db: Session = Depends(get_db)
) -> Booking:
    fields: dict[str, str] = {}
    if isinstance(body, TestDriveIn) and not body.consent:
        fields["consent"] = "consentRequired"
    model = db.scalar(select(VehicleModel).where(VehicleModel.slug == body.model_slug, VehicleModel.active))
    if model is None:
        fields["modelSlug"] = "invalidChoice"
    if body.timeslot not in booking_config().timeslots:
        fields["timeslot"] = "invalidChoice"
    if db.get(Province, body.province_code) is None:
        fields["provinceCode"] = "invalidChoice"

    location = None
    if isinstance(body, ServiceIn):
        location = db.scalar(select(Location).where(Location.slug == body.location_slug))
        if (
            location is None
            or location.type not in SERVICE_LOCATION_TYPES
            or location.province_code != body.province_code
        ):
            fields["locationSlug"] = "invalidChoice"
        if not set(body.services) <= booking_config().service_codes:
            fields["services"] = "invalidChoice"
    if fields:
        raise _invalid(fields)
    assert model is not None  # noqa: S101 - đã kiểm tra ở trên

    booking = Booking(
        user_id=user.id if user else None,
        kind=body.kind,
        model_id=model.id,
        full_name=body.full_name.strip(),
        phone=body.phone,
        email=body.email,
        date=body.date,
        timeslot=body.timeslot,
        province_code=body.province_code,
        note=(body.note or "").strip() or None,
    )
    if isinstance(body, TestDriveIn):
        booking.address = (body.address or "").strip() or None
        booking.staff_code = (body.staff_code or "").strip() or None
        if body.newsletter and body.email:
            subscribe(db, body.email, locale=body.locale, source="/lai-thu")
    else:
        booking.location_id = location.id if location else None
        booking.odo_km = body.odo_km
        booking.license_plate = body.license_plate
        booking.services = sorted(set(body.services))
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@router.get("", response_model=list[BookingOut])
def list_bookings(user: User = Depends(current_user), db: Session = Depends(get_db)) -> list[Booking]:
    """Lịch của tôi (F-41), mới nhất trước."""
    return list(
        db.scalars(
            select(Booking)
            .where(Booking.user_id == user.id)
            .order_by(Booking.date.desc(), Booking.created_at.desc())
        ).all()
    )
