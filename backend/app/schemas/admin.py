"""Trang quản trị (F-50): bảng giao dịch có phân trang, đổi trạng thái, và danh mục admin sửa được."""

from datetime import datetime
from typing import Any, Literal

from pydantic import Field, model_validator
from pydantic_core import PydanticCustomError

from app.catalog import CatalogLocation, CatalogVehicle
from app.models.commerce import ORDER_STATUSES, VOUCHER_TYPES
from app.models.service import BOOKING_STATUSES, TICKET_STATUSES
from app.schemas.bookings import BookingOut
from app.schemas.common import ApiModel, ApiOut
from app.schemas.forms import LeadOut
from app.schemas.orders import OrderOut
from app.schemas.tickets import TicketOut

SLUG = r"^[a-z0-9]+(-[a-z0-9]+)*$"
PAGE_SIZE = 20


class _Page(ApiOut):
    total: int
    page: int
    page_size: int


class OrderPage(_Page):
    items: list[OrderOut]


class BookingPage(_Page):
    items: list[BookingOut]


class TicketPage(_Page):
    items: list[TicketOut]


class LeadPage(_Page):
    items: list[LeadOut]


class OrderStatusIn(ApiModel):
    status: Literal[ORDER_STATUSES]  # type: ignore[valid-type]


class BookingStatusIn(ApiModel):
    status: Literal[BOOKING_STATUSES]  # type: ignore[valid-type]


class TicketStatusIn(ApiModel):
    status: Literal[TICKET_STATUSES]  # type: ignore[valid-type]


class StatsOut(ApiOut):
    orders: dict[str, int]
    bookings: dict[str, int]
    tickets: dict[str, int]
    leads: int


# --- Danh mục ---


class VehicleIn(CatalogVehicle):
    """Một mẫu xe kèm phiên bản, màu, pin (cùng dạng một mục trong vehicles.json)."""

    slug: str = Field(pattern=SLUG, max_length=60)
    name: str = Field(min_length=1, max_length=80)
    seats: int = Field(ge=1, le=100)
    range_km: float | None = Field(default=None, ge=0)
    image: str | None = Field(default=None, max_length=255)


class VehicleAdminOut(ApiOut):
    """vehicle_json() + cờ cho biết xe đã có đơn hoặc lịch hẹn (không xoá được, chỉ ẩn)."""

    vehicle: dict[str, Any]
    in_use: bool


class LocationIn(CatalogLocation):
    slug: str = Field(pattern=SLUG, max_length=100)
    name: str = Field(min_length=2, max_length=120)
    address: str = Field(min_length=2, max_length=255)
    phone: str | None = Field(default=None, max_length=30)
    open_hours: str | None = Field(default=None, max_length=60)


class LocationPage(_Page):
    items: list[dict[str, Any]]


class VoucherIn(ApiModel):
    code: str = Field(pattern=r"^[A-Z0-9_-]{3,30}$")
    discount: int = Field(gt=0)
    type: Literal[VOUCHER_TYPES]  # type: ignore[valid-type]
    max_discount: int | None = Field(default=None, gt=0)
    valid_from: datetime
    valid_to: datetime
    model_slugs: list[str] = Field(default_factory=list, max_length=50)
    usage_limit: int | None = Field(default=None, gt=0)
    active: bool = True

    @model_validator(mode="after")
    def _check(self) -> "VoucherIn":
        if self.valid_to <= self.valid_from:
            raise PydanticCustomError("dateRange", "Ngày kết thúc phải sau ngày bắt đầu")
        if self.type == "percent" and self.discount > 100:
            raise PydanticCustomError("percentRange", "Phần trăm giảm tối đa 100")
        return self


class VoucherOut(ApiOut):
    code: str
    discount: int
    type: str
    max_discount: int | None
    valid_from: datetime
    valid_to: datetime
    model_slugs: list[str]
    usage_limit: int | None
    used_count: int
    active: bool
