import uuid
from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.common import ApiModel, ApiOut, Email, IdNumber, Phone, TaxCode

BatteryKind = Literal["included", "rental"]


class SelectionIn(ApiModel):
    """Lựa chọn ở bước 1 (F-20). Giá không gửi lên: server tự tính."""

    model_slug: str = Field(max_length=60)
    variant_slug: str = Field(max_length=40)
    exterior_slug: str = Field(max_length=40)
    interior_slug: str | None = Field(default=None, max_length=40)
    battery: BatteryKind | None = None


class PriceOut(ApiOut):
    variant_price: int
    color_surcharge: int
    battery_delta: int
    subtotal: int
    discount: int
    total: int


class QuoteOut(ApiOut):
    price: PriceOut
    deposit_amount: int


class VoucherValidateIn(SelectionIn):
    code: str = Field(min_length=1, max_length=30)


class VoucherValidateOut(ApiOut):
    code: str
    discount: int
    price: PriceOut


class OrderCreateIn(SelectionIn):
    customer_type: Literal["individual", "business"] = "individual"
    full_name: str = Field(min_length=2, max_length=100)
    phone: Phone
    id_number: IdNumber  # chỉ kiểm tra định dạng; DB lưu dạng che (SPEC §1.4)
    email: Email
    company_name: str | None = Field(default=None, max_length=150)
    tax_code: TaxCode | None = None
    province_code: str = Field(max_length=40)
    showroom_slug: str = Field(max_length=100)
    promotion_code: str | None = Field(default=None, max_length=40)
    voucher_code: str | None = Field(default=None, max_length=30)
    sales_code: str | None = Field(default=None, max_length=30)
    payment_method: Literal["atm", "card", "qr"]
    accept_terms: bool


class MockPaymentIn(ApiModel):
    outcome: Literal["success", "failure"]


class NamedOut(ApiOut):
    slug: str
    name: str


class ColorOut(ApiOut):
    slug: str
    name: str
    hex: str


class ModelOut(NamedOut):
    image: str | None


class ShowroomOut(NamedOut):
    address: str


class OrderOut(ApiOut):
    id: uuid.UUID
    code: str
    status: str
    model: ModelOut
    variant: NamedOut
    ext_color: ColorOut
    int_color: ColorOut | None
    battery: BatteryKind | None
    customer_type: str
    full_name: str
    phone: str
    id_number_masked: str
    email: str
    company_name: str | None
    tax_code: str | None
    province_code: str
    showroom: ShowroomOut
    voucher_code: str | None
    promotion_code: str | None
    sales_code: str | None
    price: PriceOut
    total_price: int
    deposit_amount: int
    payment_method: str | None
    expires_at: datetime
    paid_at: datetime | None
    created_at: datetime
