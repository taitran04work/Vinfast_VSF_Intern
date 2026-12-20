"""Thông tin người dùng đang đăng nhập (F-40, F-42)."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import current_user
from app.errors import ApiError
from app.models import Booking, Order, User
from app.schemas.auth import UserOut
from app.schemas.common import VN_TZ, today_vn
from app.schemas.me import MyVehicleOut, NewsletterIn, ProfileIn
from app.services.bookings import next_maintenance
from app.services.marketing import subscribe, unsubscribe

router = APIRouter(prefix="/me", tags=["me"])


@router.get("", response_model=UserOut)
def get_me(user: User = Depends(current_user)) -> User:
    return user


@router.patch("", response_model=UserOut)
def update_me(body: ProfileIn, user: User = Depends(current_user), db: Session = Depends(get_db)) -> User:
    data = body.model_dump(exclude_unset=True)
    if "name" in data:
        if data["name"] is None:
            # Họ tên bắt buộc: không cho xoá
            raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", {"name": "required"})
        user.name = data["name"].strip()
    if "phone" in data:
        user.phone = data["phone"]
    if "birth_date" in data:
        user.birth_date = data["birth_date"]
    if "address" in data:
        user.address = (data["address"] or "").strip() or None
    db.commit()
    db.refresh(user)
    return user


@router.put("/newsletter", response_model=UserOut)
def set_newsletter(
    body: NewsletterIn, user: User = Depends(current_user), db: Session = Depends(get_db)
) -> User:
    """Đăng ký / huỷ nhận Email Marketing; huỷ thì lưu lý do (F-42)."""
    if body.subscribed:
        subscribe(db, user.email, locale=body.locale, source="/tai-khoan/thong-tin")
    else:
        reason = body.reason
        if reason == "other" and body.reason_text and body.reason_text.strip():
            reason = f"other: {body.reason_text.strip()}"
        unsubscribe(db, user.email, reason=reason)
    user.newsletter = body.subscribed
    db.commit()
    db.refresh(user)
    return user


@router.get("/vehicles", response_model=list[MyVehicleOut])
def my_vehicles(user: User = Depends(current_user), db: Session = Depends(get_db)) -> list[MyVehicleOut]:
    """Xe của tôi = đơn đã thanh toán, kèm lịch bảo dưỡng tiếp theo (SPEC §6.8 mục 8)."""
    orders = db.scalars(
        select(Order).where(Order.user_id == user.id, Order.status == "paid").order_by(Order.paid_at.desc())
    ).all()
    upcoming = db.scalars(
        select(Booking)
        .where(
            Booking.user_id == user.id,
            Booking.kind == "service",
            Booking.status.in_(("new", "confirmed")),
            Booking.date >= today_vn(),
        )
        .order_by(Booking.date)
    ).all()
    result = []
    for order in orders:
        assert order.paid_at is not None  # noqa: S101 - đơn paid luôn có paid_at
        booked = next((b.date for b in upcoming if b.model_id == order.model_id), None)
        result.append(
            MyVehicleOut.model_validate(
                {
                    "order_code": order.code,
                    "model": order.model,
                    "variant": order.variant,
                    "ext_color": order.ext_color,
                    "showroom": order.showroom,
                    "paid_at": order.paid_at,
                    "next_maintenance": next_maintenance(order.paid_at.astimezone(VN_TZ).date(), booked),
                    "maintenance_booked": booked is not None,
                }
            )
        )
    return result
