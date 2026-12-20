"""Model SQLAlchemy (SPEC §5). Import ở đây để Alembic thấy đủ bảng khi autogenerate."""

from app.models.account import PasswordResetToken, User
from app.models.base import Base, catalog_id
from app.models.catalog import (
    BatteryOption,
    CatalogSetting,
    Color,
    Location,
    Province,
    Variant,
    VehicleModel,
    Ward,
)
from app.models.commerce import Order, Voucher
from app.models.service import Booking, Lead, Subscriber, SupportTicket

__all__ = [
    "Base",
    "BatteryOption",
    "CatalogSetting",
    "Booking",
    "Color",
    "Lead",
    "Location",
    "Order",
    "PasswordResetToken",
    "Province",
    "Subscriber",
    "SupportTicket",
    "User",
    "Variant",
    "VehicleModel",
    "Voucher",
    "Ward",
    "catalog_id",
]
