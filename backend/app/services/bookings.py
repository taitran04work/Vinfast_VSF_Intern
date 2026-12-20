"""Cấu hình đặt lịch (SPEC §6.8): khung giờ và cây dịch vụ, đọc từ data/catalog/services.json."""

import json
from dataclasses import dataclass
from datetime import date, timedelta
from functools import lru_cache

from app.config import get_settings

# Gợi ý lịch bảo dưỡng tiếp theo khi chưa có lịch dịch vụ nào (SPEC §6.8 mục 8)
MAINTENANCE_INTERVAL = timedelta(days=182)


@dataclass(frozen=True)
class BookingConfig:
    timeslots: tuple[str, ...]
    service_codes: frozenset[str]  # chỉ mã lá (hạng mục)


@lru_cache
def booking_config() -> BookingConfig:
    path = get_settings().catalog_dir / "services.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    codes = [item["code"] for group in data["groups"] for sub in group["children"] for item in sub["items"]]
    if len(codes) != len(set(codes)):
        raise ValueError("services.json: mã hạng mục bị trùng")
    return BookingConfig(timeslots=tuple(data["timeslots"]), service_codes=frozenset(codes))


def next_maintenance(paid_at: date, upcoming: date | None) -> date:
    """Lịch dịch vụ sắp tới nếu có, nếu không thì ngày thanh toán + 6 tháng."""
    return upcoming or paid_at + MAINTENANCE_INTERVAL
