"""Voucher và đơn đặt cọc (SPEC §5, quy tắc ở §6.8)."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, Timestamps, UuidPk, enum_check
from app.models.catalog import BatteryOption, Color, Location, Variant, VehicleModel

VOUCHER_TYPES = ("amount", "percent")
CUSTOMER_TYPES = ("individual", "business")
PAYMENT_METHODS = ("atm", "card", "qr")
ORDER_STATUSES = ("pending", "paid", "failed", "cancelled")


class Voucher(Base):
    __tablename__ = "vouchers"
    __table_args__ = (
        CheckConstraint(enum_check("type", VOUCHER_TYPES), name="type"),
        CheckConstraint("discount > 0", name="discount_positive"),
        CheckConstraint("usage_limit IS NULL OR used_count <= usage_limit", name="usage"),
    )

    code: Mapped[str] = mapped_column(String(30), primary_key=True)  # chữ hoa
    discount: Mapped[int] = mapped_column(BigInteger)  # VNĐ nếu amount, % nếu percent
    type: Mapped[str] = mapped_column(String(10))
    max_discount: Mapped[int | None] = mapped_column(BigInteger)
    valid_from: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    valid_to: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # Slug mẫu xe được áp dụng; rỗng = mọi xe
    model_slugs: Mapped[list[str]] = mapped_column(ARRAY(String(60)), default=list, server_default="{}")
    usage_limit: Mapped[int | None] = mapped_column(Integer)
    used_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")


class Order(UuidPk, Timestamps, Base):
    __tablename__ = "orders"
    __table_args__ = (
        CheckConstraint(enum_check("status", ORDER_STATUSES), name="status"),
        CheckConstraint(enum_check("customer_type", CUSTOMER_TYPES), name="customer_type"),
        CheckConstraint(
            f"payment_method IS NULL OR {enum_check('payment_method', PAYMENT_METHODS)}",
            name="payment_method",
        ),
        Index("ix_orders_user_created", "user_id", "created_at"),
    )

    code: Mapped[str] = mapped_column(String(20), unique=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    model_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vehicle_models.id"))
    variant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("variants.id"))
    ext_color_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("colors.id"))
    int_color_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("colors.id"))
    battery_option_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("battery_options.id"))

    customer_type: Mapped[str] = mapped_column(String(12))
    full_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(20))
    id_number_masked: Mapped[str] = mapped_column(String(20))  # chỉ dạng ********1234 (SPEC §1.4)
    email: Mapped[str] = mapped_column(String(254))
    company_name: Mapped[str | None] = mapped_column(String(150))
    tax_code: Mapped[str | None] = mapped_column(String(13))

    province_code: Mapped[str] = mapped_column(ForeignKey("provinces.code"))
    showroom_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("locations.id"))
    promotion_code: Mapped[str | None] = mapped_column(String(40))
    voucher_code: Mapped[str | None] = mapped_column(ForeignKey("vouchers.code"))
    sales_code: Mapped[str | None] = mapped_column(String(30))

    # Chụp lại cách tính giá lúc đặt để lịch sử không đổi khi bảng giá đổi
    price_breakdown: Mapped[dict[str, Any]] = mapped_column(JSON)
    total_price: Mapped[int] = mapped_column(BigInteger)
    deposit_amount: Mapped[int] = mapped_column(BigInteger)
    payment_method: Mapped[str | None] = mapped_column(String(10))
    status: Mapped[str] = mapped_column(String(10), default="pending", server_default="pending")
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    model: Mapped[VehicleModel] = relationship(lazy="joined")
    variant: Mapped[Variant] = relationship(lazy="joined")
    ext_color: Mapped[Color] = relationship(foreign_keys=[ext_color_id], lazy="joined")
    int_color: Mapped[Color | None] = relationship(foreign_keys=[int_color_id], lazy="joined")
    battery_option: Mapped[BatteryOption | None] = relationship(lazy="joined")
    showroom: Mapped[Location] = relationship(lazy="joined")
