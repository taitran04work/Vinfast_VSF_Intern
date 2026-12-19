"""Đọc và kiểm tra data/catalog/*.json (SPEC §6.1). Dùng cho seed; JSON sai cấu trúc thì seed dừng ngay."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator
from pydantic.alias_generators import to_camel

from app.config import get_settings
from app.models.catalog import LOCATION_TYPES, VEHICLE_GROUPS, VEHICLE_TYPES

LocationType = Literal[LOCATION_TYPES]  # type: ignore[valid-type]


class _Item(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="ignore")


class CatalogVariant(_Item):
    slug: str
    name: str
    price: int = Field(gt=0)


class CatalogColor(_Item):
    slug: str
    name: str
    hex: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")
    tier: Literal["basic", "premium"]
    surcharge: int = Field(ge=0)
    type: Literal["exterior", "interior"]


class CatalogBattery(_Item):
    kind: Literal["included", "rental"]
    price_delta: int


class CatalogVehicle(_Item):
    slug: str
    name: str
    type: Literal[VEHICLE_TYPES]  # type: ignore[valid-type]
    group: Literal[VEHICLE_GROUPS]  # type: ignore[valid-type]
    segment: str | None = None
    seats: int
    seats_label: str | None = None
    range_km: float | None = None
    range_standard: str | None = None
    base_price: int = Field(gt=0)
    deposit_amount: int = Field(gt=0)
    image: str | None = None
    order: int = 0
    active: bool = True
    variants: list[CatalogVariant] = Field(min_length=1)
    colors: list[CatalogColor] = Field(min_length=1)
    battery_options: list[CatalogBattery] = []
    specs: dict[str, Any] = {}

    @model_validator(mode="after")
    def _check(self) -> "CatalogVehicle":
        if not any(c.type == "exterior" for c in self.colors):
            raise ValueError(f"{self.slug}: cần ít nhất 1 màu ngoại thất")
        for name, items in (("variants", self.variants), ("colors", self.colors)):
            keys = [(getattr(i, "type", ""), i.slug) for i in items]
            if len(keys) != len(set(keys)):
                raise ValueError(f"{self.slug}: slug trùng trong {name}")
        if self.battery_options and not any(b.kind == "included" for b in self.battery_options):
            raise ValueError(f"{self.slug}: có tuỳ chọn pin thì phải có 'included'")
        return self


class CatalogProvince(_Item):
    code: str
    name: str
    lat: float
    lng: float


class CatalogLocation(_Item):
    slug: str
    type: LocationType
    name: str
    address: str
    province_code: str
    ward_code: str | None = None
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    phone: str | None = None
    open_hours: str | None = None


class Catalog(BaseModel):
    vehicles: list[CatalogVehicle]
    provinces: list[CatalogProvince]
    locations: list[CatalogLocation]

    @model_validator(mode="after")
    def _check_refs(self) -> "Catalog":
        for label, slugs in (
            ("xe", [v.slug for v in self.vehicles]),
            ("tỉnh", [p.code for p in self.provinces]),
            ("địa điểm", [loc.slug for loc in self.locations]),
        ):
            if len(slugs) != len(set(slugs)):
                raise ValueError(f"Mã {label} bị trùng trong danh mục")
        codes = {p.code for p in self.provinces}
        missing = {loc.province_code for loc in self.locations} - codes
        if missing:
            raise ValueError(f"Địa điểm tham chiếu tỉnh không tồn tại: {sorted(missing)}")
        return self


def _items(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8"))["items"]


def load_catalog(directory: Path | None = None) -> Catalog:
    base = directory or get_settings().catalog_dir
    return Catalog(
        vehicles=_items(base / "vehicles.json"),
        provinces=_items(base / "provinces.json"),
        locations=_items(base / "locations.json"),
    )


@lru_cache(maxsize=1)
def catalog() -> Catalog:
    return load_catalog()
