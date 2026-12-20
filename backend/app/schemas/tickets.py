"""Yêu cầu hỗ trợ (F-43). Gửi lên dạng multipart (có file đính kèm), các trường giữ tên camelCase."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.common import ApiModel, ApiOut, Email, LicensePlate, Phone

TICKET_SECTORS = ("car", "scooter", "bus")
# Chủ đề cần chọn địa điểm: loại địa điểm hợp lệ cho từng chủ đề
SUBJECT_LOCATION_TYPES: dict[str, frozenset[str]] = {
    "service": frozenset(
        {"service_car", "service_car_partner", "service_bus", "service_gsm", "service_scooter"}
    ),
    "charging": frozenset({"charging_car", "charging_scooter", "battery_swap"}),
}
TICKET_SUBJECTS = ("service", "charging", "product", "sales", "app", "other")


class TicketIn(ApiModel):
    title: str = Field(min_length=3, max_length=150)
    sector: Literal[TICKET_SECTORS] | None = None  # type: ignore[valid-type]
    vehicle: str = Field(min_length=1, max_length=60)
    subject: Literal[TICKET_SUBJECTS]  # type: ignore[valid-type]
    province_code: str | None = Field(default=None, max_length=40)
    location_slug: str | None = Field(default=None, max_length=100)
    detail: str = Field(min_length=10, max_length=4000)
    full_name: str = Field(min_length=2, max_length=100)
    phone: Phone
    email: Email
    contact_channel: Literal["email", "phone", "both"]
    license_plate: LicensePlate | None = None


class TicketLocationOut(ApiOut):
    slug: str
    name: str
    address: str


class TicketOut(ApiOut):
    id: uuid.UUID
    title: str
    sector: str | None
    vehicle: str
    subject: str
    province_code: str | None
    location: TicketLocationOut | None
    detail: str
    has_attachment: bool
    full_name: str
    phone: str
    email: str
    contact_channel: str
    license_plate: str | None
    status: str
    created_at: datetime
    updated_at: datetime
