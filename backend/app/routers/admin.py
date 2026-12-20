"""Quản trị giao dịch (F-50, SPEC §6.7): đơn đặt cọc, lịch hẹn, yêu cầu hỗ trợ, lead. Chỉ role admin.

Danh sách có phân trang (`?page=&status=&q=`), đổi trạng thái, xuất CSV.
"""

import csv
import io
import uuid
from collections.abc import Callable, Iterable
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_admin
from app.errors import ApiError
from app.models import Booking, Lead, Order, SupportTicket
from app.models.commerce import ORDER_STATUSES
from app.models.service import BOOKING_STATUSES, TICKET_STATUSES
from app.routers.orders import _expire_if_needed, _release_voucher, to_out
from app.schemas.admin import (
    PAGE_SIZE,
    BookingPage,
    BookingStatusIn,
    LeadPage,
    OrderPage,
    OrderStatusIn,
    StatsOut,
    TicketPage,
    TicketStatusIn,
)
from app.schemas.bookings import BookingOut
from app.schemas.orders import OrderOut
from app.schemas.tickets import TicketOut

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

Page = Annotated[int, Query(ge=1, le=10_000)]
Search = Annotated[str | None, Query(max_length=100)]
Status = Annotated[str | None, Query(max_length=20)]


def _check_status(status: str | None, allowed: tuple[str, ...]) -> None:
    if status and status not in allowed:
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", {"status": "invalidChoice"})


def _paginate(db: Session, stmt: Any, page: int) -> tuple[int, list[Any]]:
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    rows = list(db.scalars(stmt.limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE)).unique())
    return total, rows


def _like(q: str | None, *columns: Any) -> Any:
    pattern = f"%{(q or '').strip()}%"
    return or_(*(c.ilike(pattern) for c in columns))


# --- Tổng quan ---


@router.get("/stats", response_model=StatsOut)
def stats(db: Session = Depends(get_db)) -> StatsOut:
    def by_status(model: Any) -> dict[str, int]:
        return dict(db.execute(select(model.status, func.count()).group_by(model.status)).all())  # type: ignore[arg-type]

    return StatsOut(
        orders=by_status(Order),
        bookings=by_status(Booking),
        tickets=by_status(SupportTicket),
        leads=db.scalar(select(func.count()).select_from(Lead)) or 0,
    )


# --- Đơn đặt cọc ---


def _order_query(status: str | None, q: str | None) -> Any:
    _check_status(status, ORDER_STATUSES)
    stmt = select(Order).order_by(Order.created_at.desc())
    if status:
        stmt = stmt.where(Order.status == status)
    if q and q.strip():
        stmt = stmt.where(_like(q, Order.code, Order.full_name, Order.phone, Order.email))
    return stmt


@router.get("/orders", response_model=OrderPage)
def list_orders(
    db: Session = Depends(get_db), page: Page = 1, status: Status = None, q: Search = None
) -> OrderPage:
    total, rows = _paginate(db, _order_query(status, q), page)
    for order in rows:
        _expire_if_needed(db, order)
    return OrderPage(total=total, page=page, page_size=PAGE_SIZE, items=[to_out(o) for o in rows])


@router.patch("/orders/{code}", response_model=OrderOut)
def update_order(code: str, body: OrderStatusIn, db: Session = Depends(get_db)) -> OrderOut:
    order = db.scalar(select(Order).where(Order.code == code).with_for_update(of=Order))
    if order is None:
        raise ApiError(404, "notFound", "Không tìm thấy")
    old = order.status
    if old != body.status:
        # Huỷ đơn chưa thanh toán thì hoàn lượt voucher; mở lại đơn đã huỷ thì không cho (voucher có thể hết lượt)
        if old == "cancelled":
            raise ApiError(409, "orderClosed", "Đơn đã huỷ, không đổi được trạng thái")
        if body.status == "cancelled" and old in ("pending", "failed"):
            _release_voucher(db, order.voucher_code)
        order.status = body.status
        if body.status == "paid" and order.paid_at is None:
            order.paid_at = datetime.now(UTC)
        db.commit()
        db.refresh(order)
    return to_out(order)


# --- Lịch hẹn ---


def _booking_query(status: str | None, q: str | None, kind: str | None = None) -> Any:
    _check_status(status, BOOKING_STATUSES)
    stmt = select(Booking).order_by(Booking.created_at.desc())
    if status:
        stmt = stmt.where(Booking.status == status)
    if kind in ("test_drive", "service"):
        stmt = stmt.where(Booking.kind == kind)
    if q and q.strip():
        stmt = stmt.where(_like(q, Booking.full_name, Booking.phone, Booking.email, Booking.license_plate))
    return stmt


@router.get("/bookings", response_model=BookingPage)
def list_bookings(
    db: Session = Depends(get_db),
    page: Page = 1,
    status: Status = None,
    q: Search = None,
    kind: Annotated[str | None, Query(max_length=12)] = None,
) -> BookingPage:
    total, rows = _paginate(db, _booking_query(status, q, kind), page)
    return BookingPage.model_validate({"total": total, "page": page, "page_size": PAGE_SIZE, "items": rows})


@router.patch("/bookings/{booking_id}", response_model=BookingOut)
def update_booking(booking_id: str, body: BookingStatusIn, db: Session = Depends(get_db)) -> Booking:
    booking = _get(db, Booking, booking_id)
    booking.status = body.status
    db.commit()
    db.refresh(booking)
    return booking


# --- Yêu cầu hỗ trợ ---


def _ticket_query(status: str | None, q: str | None) -> Any:
    _check_status(status, TICKET_STATUSES)
    stmt = select(SupportTicket).order_by(SupportTicket.created_at.desc())
    if status:
        stmt = stmt.where(SupportTicket.status == status)
    if q and q.strip():
        stmt = stmt.where(
            _like(q, SupportTicket.title, SupportTicket.full_name, SupportTicket.phone, SupportTicket.email)
        )
    return stmt


@router.get("/tickets", response_model=TicketPage)
def list_tickets(
    db: Session = Depends(get_db), page: Page = 1, status: Status = None, q: Search = None
) -> TicketPage:
    total, rows = _paginate(db, _ticket_query(status, q), page)
    return TicketPage.model_validate({"total": total, "page": page, "page_size": PAGE_SIZE, "items": rows})


@router.patch("/tickets/{ticket_id}", response_model=TicketOut)
def update_ticket(ticket_id: str, body: TicketStatusIn, db: Session = Depends(get_db)) -> SupportTicket:
    ticket = _get(db, SupportTicket, ticket_id)
    ticket.status = body.status
    db.commit()
    db.refresh(ticket)
    return ticket


# --- Lead và liên hệ ---


def _lead_query(kind: str | None, q: str | None) -> Any:
    stmt = select(Lead).order_by(Lead.created_at.desc())
    if kind in ("lead", "contact"):
        stmt = stmt.where(Lead.payload["kind"].as_string() == kind)
    if q and q.strip():
        stmt = stmt.where(_like(q, Lead.full_name, Lead.phone, Lead.email, Lead.model_slug))
    return stmt


@router.get("/leads", response_model=LeadPage)
def list_leads(
    db: Session = Depends(get_db),
    page: Page = 1,
    q: Search = None,
    kind: Annotated[str | None, Query(max_length=10)] = None,
) -> LeadPage:
    total, rows = _paginate(db, _lead_query(kind, q), page)
    return LeadPage.model_validate({"total": total, "page": page, "page_size": PAGE_SIZE, "items": rows})


def _get(db: Session, model: Any, raw_id: str) -> Any:
    try:
        row = db.get(model, uuid.UUID(raw_id))
    except ValueError:
        row = None
    if row is None:
        raise ApiError(404, "notFound", "Không tìm thấy")
    return row


# --- Xuất CSV ---


def _fmt(v: Any) -> Any:
    if isinstance(v, datetime):
        return v.isoformat(timespec="seconds")
    if isinstance(v, list):
        return ", ".join(str(x) for x in v)
    return "" if v is None else v


EXPORTS: dict[str, tuple[Callable[[], Any], list[tuple[str, Callable[[Any], Any]]]]] = {
    "orders": (
        lambda: _order_query(None, None),
        [
            ("code", lambda o: o.code),
            ("status", lambda o: o.status),
            ("model", lambda o: o.model.name),
            ("variant", lambda o: o.variant.name),
            ("exterior", lambda o: o.ext_color.name),
            ("full_name", lambda o: o.full_name),
            ("phone", lambda o: o.phone),
            ("email", lambda o: o.email),
            ("province", lambda o: o.province_code),
            ("showroom", lambda o: o.showroom.name),
            ("voucher", lambda o: o.voucher_code),
            ("total_price", lambda o: o.total_price),
            ("deposit", lambda o: o.deposit_amount),
            ("payment_method", lambda o: o.payment_method),
            ("created_at", lambda o: o.created_at),
            ("paid_at", lambda o: o.paid_at),
        ],
    ),
    "bookings": (
        lambda: _booking_query(None, None),
        [
            ("id", lambda b: b.id),
            ("kind", lambda b: b.kind),
            ("status", lambda b: b.status),
            ("model", lambda b: b.model.name),
            ("full_name", lambda b: b.full_name),
            ("phone", lambda b: b.phone),
            ("email", lambda b: b.email),
            ("date", lambda b: b.date),
            ("timeslot", lambda b: b.timeslot),
            ("province", lambda b: b.province_code),
            ("location", lambda b: b.location.name if b.location else None),
            ("license_plate", lambda b: b.license_plate),
            ("services", lambda b: b.services),
            ("note", lambda b: b.note),
            ("created_at", lambda b: b.created_at),
        ],
    ),
    "tickets": (
        lambda: _ticket_query(None, None),
        [
            ("id", lambda t: t.id),
            ("status", lambda t: t.status),
            ("title", lambda t: t.title),
            ("subject", lambda t: t.subject),
            ("vehicle", lambda t: t.vehicle),
            ("full_name", lambda t: t.full_name),
            ("phone", lambda t: t.phone),
            ("email", lambda t: t.email),
            ("contact_channel", lambda t: t.contact_channel),
            ("location", lambda t: t.location.name if t.location else None),
            ("detail", lambda t: t.detail),
            ("has_attachment", lambda t: t.has_attachment),
            ("created_at", lambda t: t.created_at),
        ],
    ),
    "leads": (
        lambda: _lead_query(None, None),
        [
            ("kind", lambda lead: lead.payload.get("kind")),
            ("full_name", lambda lead: lead.full_name),
            ("phone", lambda lead: lead.phone),
            ("email", lambda lead: lead.email),
            ("model", lambda lead: lead.model_slug),
            ("source", lambda lead: lead.source),
            ("message", lambda lead: lead.payload.get("message") or lead.payload.get("note")),
            ("created_at", lambda lead: lead.created_at),
        ],
    ),
}


def _csv(rows: Iterable[Any], columns: list[tuple[str, Callable[[Any], Any]]]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([name for name, _ in columns])
    for row in rows:
        # Chặn công thức Excel (CSV injection): ô bắt đầu bằng = + - @ được thêm dấu nháy
        cells = [_fmt(get(row)) for _, get in columns]
        writer.writerow(
            [f"'{c}" if isinstance(c, str) and c[:1] in ("=", "+", "-", "@") else c for c in cells]
        )
    return buf.getvalue()


@router.get("/export/{table}.csv", response_class=Response)
def export_csv(table: str, db: Session = Depends(get_db)) -> Response:
    if table not in EXPORTS:
        raise ApiError(404, "notFound", "Không tìm thấy")
    query, columns = EXPORTS[table]
    rows = db.scalars(query()).unique()
    # BOM để Excel mở đúng tiếng Việt
    content = "\ufeff" + _csv(rows, columns)
    stamp = datetime.now(UTC).strftime("%Y%m%d")
    return Response(
        content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{table}-{stamp}.csv"'},
    )
