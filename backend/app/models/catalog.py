"""Bảng danh mục (SPEC §5). Nguồn là data/catalog/*.json; seed upsert vào đây để bảng giao dịch có khoá ngoại.

Không sửa trực tiếp trong DB: sửa JSON rồi chạy lại seed.
"""

import uuid
from typing import Any

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, enum_check

VEHICLE_TYPES = ("car", "scooter", "bus")
VEHICLE_GROUPS = ("personal", "service", "ice", "premium", "mid", "basic")
COLOR_TIERS = ("basic", "premium")
COLOR_TYPES = ("exterior", "interior")
BATTERY_KINDS = ("included", "rental")
LOCATION_TYPES = (
    "showroom_car",
    "showroom_scooter",
    "service_car",
    "service_car_partner",
    "service_bus",
    "service_gsm",
    "service_scooter",
    "charging_car",
    "charging_scooter",
    "battery_swap",
)


class VehicleModel(Base):
    __tablename__ = "vehicle_models"
    __table_args__ = (
        CheckConstraint(enum_check("type", VEHICLE_TYPES), name="type"),
        CheckConstraint(enum_check("group", VEHICLE_GROUPS), name="group"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True)
    name: Mapped[str] = mapped_column(String(80))
    type: Mapped[str] = mapped_column(String(10))
    group: Mapped[str] = mapped_column(String(10))
    segment: Mapped[str | None] = mapped_column(String(20))
    seats: Mapped[int] = mapped_column(Integer)
    range_km: Mapped[float | None] = mapped_column(Float)
    base_price: Mapped[int] = mapped_column(BigInteger)
    deposit_amount: Mapped[int] = mapped_column(BigInteger)
    image: Mapped[str | None] = mapped_column(String(255))
    specs: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    order: Mapped[int] = mapped_column(Integer, default=0)
    active: Mapped[bool] = mapped_column(Boolean, default=True)

    variants: Mapped[list["Variant"]] = relationship(back_populates="model", order_by="Variant.price")
    colors: Mapped[list["Color"]] = relationship(back_populates="model")
    battery_options: Mapped[list["BatteryOption"]] = relationship(back_populates="model")


class Variant(Base):
    __tablename__ = "variants"
    __table_args__ = (UniqueConstraint("model_id", "slug"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    model_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vehicle_models.id", ondelete="CASCADE"))
    slug: Mapped[str] = mapped_column(String(40))
    name: Mapped[str] = mapped_column(String(60))
    price: Mapped[int] = mapped_column(BigInteger)

    model: Mapped[VehicleModel] = relationship(back_populates="variants")


class Color(Base):
    __tablename__ = "colors"
    __table_args__ = (
        UniqueConstraint("model_id", "type", "slug"),
        CheckConstraint(enum_check("tier", COLOR_TIERS), name="tier"),
        CheckConstraint(enum_check("type", COLOR_TYPES), name="type"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    model_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vehicle_models.id", ondelete="CASCADE"))
    slug: Mapped[str] = mapped_column(String(40))
    name: Mapped[str] = mapped_column(String(60))
    hex: Mapped[str] = mapped_column(String(7))
    tier: Mapped[str] = mapped_column(String(10))
    surcharge: Mapped[int] = mapped_column(BigInteger, default=0)
    type: Mapped[str] = mapped_column(String(10))

    model: Mapped[VehicleModel] = relationship(back_populates="colors")


class BatteryOption(Base):
    __tablename__ = "battery_options"
    __table_args__ = (
        UniqueConstraint("model_id", "kind"),
        CheckConstraint(enum_check("kind", BATTERY_KINDS), name="kind"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    model_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vehicle_models.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(10))
    price_delta: Mapped[int] = mapped_column(BigInteger, default=0)

    model: Mapped[VehicleModel] = relationship(back_populates="battery_options")


class Province(Base):
    __tablename__ = "provinces"

    code: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)


class Ward(Base):
    __tablename__ = "wards"

    code: Mapped[str] = mapped_column(String(60), primary_key=True)
    province_code: Mapped[str] = mapped_column(ForeignKey("provinces.code", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(80))


class Location(Base):
    __tablename__ = "locations"
    __table_args__ = (
        CheckConstraint(enum_check("type", LOCATION_TYPES), name="type"),
        # Tra cứu theo tỉnh + loại: bản đồ, chọn showroom (F-20), chọn xưởng (F-22)
        Index("ix_locations_province_type", "province_code", "type"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True)
    type: Mapped[str] = mapped_column(String(24))
    name: Mapped[str] = mapped_column(String(120))
    address: Mapped[str] = mapped_column(String(255))
    province_code: Mapped[str] = mapped_column(ForeignKey("provinces.code"))
    ward_code: Mapped[str | None] = mapped_column(ForeignKey("wards.code"))
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    phone: Mapped[str | None] = mapped_column(String(30))
    open_hours: Mapped[str | None] = mapped_column(String(60))
