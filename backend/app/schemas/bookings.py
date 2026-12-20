import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import Discriminator, Field, Tag

from app.schemas.auth import Locale
from app.schemas.common import ApiModel, ApiOut, BookingDate, Email, LicensePlate, Phone


class _BookingBase(ApiModel):
    model_slug: str = Field(max_length=60)
    full_name: str = Field(min_length=2, max_length=100)
    phone: Phone
    email: Email | None = None
    date: BookingDate
    timeslot: str = Field(max_length=11)
    province_code: str = Field(max_length=40)
    note: str | None = Field(default=None, max_length=1000)
    locale: Locale = "vi"


class TestDriveIn(_BookingBase):
    """F-21: không cần đăng nhập."""

    kind: Literal["test_drive"]
    address: str | None = Field(default=None, max_length=255)
    staff_code: str | None = Field(default=None, max_length=30)
    newsletter: bool = False
    consent: bool  # bắt buộc true; kiểm tra ở router để trả mã consentRequired


class ServiceIn(_BookingBase):
    """F-22: xe, số km, biển số, hạng mục dịch vụ, xưởng dịch vụ trong tỉnh đã chọn."""

    kind: Literal["service"]
    odo_km: int = Field(ge=0, le=1_000_000)
    license_plate: LicensePlate
    services: list[str] = Field(min_length=1, max_length=30)
    location_slug: str = Field(max_length=100)


def _kind_tag(v: object) -> str | None:
    kind = v.get("kind") if isinstance(v, dict) else getattr(v, "kind", None)
    return f"@{kind}" if isinstance(kind, str) else None


# Tag có tiền tố "@" để errors.py bỏ khỏi tên trường: lỗi trả "odoKm" chứ không phải "service.odoKm"
BookingIn = Annotated[
    Annotated[TestDriveIn, Tag("@test_drive")] | Annotated[ServiceIn, Tag("@service")],
    Discriminator(_kind_tag, custom_error_type="kindInvalid", custom_error_message="kind không hợp lệ"),
]


class BookingModelOut(ApiOut):
    slug: str
    name: str
    image: str | None


class BookingLocationOut(ApiOut):
    slug: str
    name: str
    address: str


class BookingOut(ApiOut):
    id: uuid.UUID
    kind: str
    status: str
    model: BookingModelOut
    full_name: str
    phone: str
    email: str | None
    date: date
    timeslot: str
    province_code: str
    address: str | None
    location: BookingLocationOut | None
    odo_km: int | None
    license_plate: str | None
    services: list[str] | None
    note: str | None
    created_at: datetime
