from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, Field
from pydantic_core import PydanticCustomError

from app.schemas.auth import Locale
from app.schemas.common import ApiModel, ApiOut, Phone, today_vn
from app.schemas.orders import ColorOut, ModelOut, NamedOut, ShowroomOut


def _birth_date(v: date) -> date:
    today = today_vn()
    if v > today or v.year < today.year - 120:
        raise PydanticCustomError("birthDateInvalid", "Ngày sinh không hợp lệ")
    return v


BirthDate = Annotated[date, AfterValidator(_birth_date)]


class ProfileIn(ApiModel):
    """PATCH /me: trường nào gửi lên thì cập nhật; gửi null để xoá trường tuỳ chọn."""

    name: str | None = Field(default=None, min_length=2, max_length=100)
    phone: Phone | None = None
    birth_date: BirthDate | None = None
    address: str | None = Field(default=None, max_length=255)


UNSUBSCRIBE_REASONS = ("tooMany", "notRelevant", "neverSignedUp", "noLongerInterested", "other")


class NewsletterIn(ApiModel):
    subscribed: bool
    # 4 lý do có sẵn + "other" kèm nội dung (F-42)
    reason: Literal[UNSUBSCRIBE_REASONS] | None = None  # type: ignore[valid-type]
    reason_text: str | None = Field(default=None, max_length=200)
    locale: Locale = "vi"


class MyVehicleOut(ApiOut):
    order_code: str
    model: ModelOut
    variant: NamedOut
    ext_color: ColorOut
    showroom: ShowroomOut
    paid_at: datetime
    next_maintenance: date
    # True nếu next_maintenance là lịch dịch vụ đã đặt, False nếu chỉ là gợi ý paid_at + 6 tháng
    maintenance_booked: bool
