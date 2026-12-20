"""Lịch hẹn (lái thử, dịch vụ), yêu cầu hỗ trợ, lead và đăng ký nhận tin (SPEC §5)."""

import datetime as dt
import uuid
from typing import Any

from sqlalchemy import JSON, CheckConstraint, Date, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, CreatedAt, Timestamps, UuidPk, enum_check
from app.models.catalog import Location, VehicleModel

BOOKING_KINDS = ("test_drive", "service")
BOOKING_STATUSES = ("new", "confirmed", "done", "cancelled")
TICKET_STATUSES = ("new", "in_progress", "closed")
CONTACT_CHANNELS = ("email", "phone", "both")


class Booking(UuidPk, Timestamps, Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint(enum_check("kind", BOOKING_KINDS), name="kind"),
        CheckConstraint(enum_check("status", BOOKING_STATUSES), name="status"),
        Index("ix_bookings_user_date", "user_id", "date"),
    )

    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    kind: Mapped[str] = mapped_column(String(12))
    model_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vehicle_models.id"))
    full_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(254))
    date: Mapped[dt.date] = mapped_column(Date)
    timeslot: Mapped[str] = mapped_column(String(11))  # "08:00-09:00"
    province_code: Mapped[str] = mapped_column(ForeignKey("provinces.code"))
    address: Mapped[str | None] = mapped_column(String(255))
    location_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("locations.id"))
    odo_km: Mapped[int | None] = mapped_column(Integer)
    license_plate: Mapped[str | None] = mapped_column(String(15))
    services: Mapped[list[str] | None] = mapped_column(JSON)
    note: Mapped[str | None] = mapped_column(Text)
    staff_code: Mapped[str | None] = mapped_column(String(30))
    status: Mapped[str] = mapped_column(String(10), default="new", server_default="new")

    model: Mapped[VehicleModel] = relationship(lazy="joined")
    location: Mapped[Location | None] = relationship(lazy="joined")


class SupportTicket(UuidPk, Timestamps, Base):
    __tablename__ = "support_tickets"
    __table_args__ = (
        CheckConstraint(enum_check("status", TICKET_STATUSES), name="status"),
        CheckConstraint(enum_check("contact_channel", CONTACT_CHANNELS), name="contact_channel"),
        Index("ix_support_tickets_user_status", "user_id", "status"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(150))
    sector: Mapped[str | None] = mapped_column(String(40))
    vehicle: Mapped[str] = mapped_column(String(60))
    subject: Mapped[str] = mapped_column(String(60))
    province_code: Mapped[str | None] = mapped_column(ForeignKey("provinces.code"))
    location_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("locations.id"))
    detail: Mapped[str] = mapped_column(Text)
    attachment_path: Mapped[str | None] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(20))
    email: Mapped[str] = mapped_column(String(254))
    contact_channel: Mapped[str] = mapped_column(String(5))
    license_plate: Mapped[str | None] = mapped_column(String(15))
    status: Mapped[str] = mapped_column(String(12), default="new", server_default="new")

    location: Mapped[Location | None] = relationship(lazy="joined")

    @property
    def has_attachment(self) -> bool:
        return self.attachment_path is not None


class Lead(UuidPk, CreatedAt, Base):
    __tablename__ = "leads"

    source: Mapped[str] = mapped_column(String(255))  # đường dẫn trang gửi form
    locale: Mapped[str] = mapped_column(String(5))
    full_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(254))
    model_slug: Mapped[str | None] = mapped_column(String(60))
    payload: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)


class Subscriber(Timestamps, Base):
    __tablename__ = "subscribers"

    email: Mapped[str] = mapped_column(String(254), primary_key=True)
    locale: Mapped[str] = mapped_column(String(5))
    source: Mapped[str] = mapped_column(String(255))
    unsubscribed_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    unsubscribe_reason: Mapped[str | None] = mapped_column(String(255))
