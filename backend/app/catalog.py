"""Cấu trúc danh mục (SPEC §6.1) và đọc data/catalog/*.json.

Các model ở đây dùng chung cho seed (JSON sai cấu trúc thì seed dừng ngay) và cho admin (F-50) kiểm tra dữ liệu
gửi lên trước khi ghi DB.
"""

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator
from pydantic.alias_generators import to_camel
from pydantic_core import PydanticCustomError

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
        # Mã lỗi (tham số đầu) để trang admin dịch; câu tiếng Việt để seed báo lỗi dễ đọc
        if not any(c.type == "exterior" for c in self.colors):
            raise PydanticCustomError("exteriorRequired", f"{self.slug}: cần ít nhất 1 màu ngoại thất")
        for name, items in (("variants", self.variants), ("colors", self.colors)):
            keys = [(getattr(i, "type", ""), i.slug) for i in items]
            if len(keys) != len(set(keys)):
                raise PydanticCustomError("duplicateSlug", f"{self.slug}: slug trùng trong {name}")
        kinds = [b.kind for b in self.battery_options]
        if len(kinds) != len(set(kinds)):
            raise PydanticCustomError("duplicateSlug", f"{self.slug}: tuỳ chọn pin bị trùng")
        if self.battery_options and "included" not in kinds:
            raise PydanticCustomError(
                "includedRequired", f"{self.slug}: có tuỳ chọn pin thì phải có 'included'"
            )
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


# --- Biểu phí lăn bánh (F-25) và gói vay (F-26): khớp FeeConfig / LoanConfig ở src/lib/estimate.ts ---

Rate = Field(ge=0, le=100)
Money = Field(ge=0)


class _Doc(BaseModel):
    """Tài liệu cấu hình: giữ tên khoá camelCase như file JSON; khoá lạ bị từ chối."""

    model_config = ConfigDict(extra="forbid")


class CarRegistrationTax(_Doc):
    evRate: float = Rate
    evUntil: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    standardRate: float = Rate
    byProvince: dict[str, float]


class AreaAmounts(_Doc):
    areaI: int = Money
    areaII: int = Money
    areaIII: int = Money


class CarFees(_Doc):
    registrationTax: CarRegistrationTax
    plateFee: AreaAmounts
    roadFeePerYear: dict[Literal["passenger", "cargo"], int]
    insurancePerYear: dict[Literal["under6Seats", "from6To11Seats", "cargo"], int]
    inspectionFee: int = Money
    otherFees: int = Money
    cargoSegments: list[str]


class ScooterPlateFee(_Doc):
    brackets: list[int]
    areaI: list[int]
    areaII: list[int]
    areaIII: list[int]

    @model_validator(mode="after")
    def _levels(self) -> "ScooterPlateFee":
        if any(len(v) != len(self.brackets) + 1 for v in (self.areaI, self.areaII, self.areaIII)):
            raise ValueError("Mỗi khu vực cần số mức phí = số mốc giá + 1")
        return self


class ScooterFees(_Doc):
    registrationTax: dict[Literal["areaIRate", "standardRate"], float]
    plateFee: ScooterPlateFee
    roadFeePerYear: int = Money
    insurancePerYear: int = Money
    inspectionFee: int = Money
    otherFees: int = Money


class Promotion(_Doc):
    code: str
    percent: float | None = Field(default=None, ge=0, le=100)
    amount: int | None = Field(default=None, ge=0)
    types: list[Literal["car", "scooter"]] | None = None


class FeeConfig(_Doc):
    asOf: str
    car: CarFees
    scooter: ScooterFees
    areas: dict[Literal["areaI", "areaII"], list[str]]
    promotions: dict[Literal["vinclub", "programs"], list[Promotion]]


class Bank(_Doc):
    code: str
    name: str
    rate: float = Field(gt=0, le=50)
    fixedMonths: int = Field(ge=0, le=120)
    floatingRate: float = Field(gt=0, le=50)


class LoanPackage(_Doc):
    code: str
    maxTermMonths: int = Field(gt=0, le=120)
    types: list[Literal["car", "scooter"]]
    customerRate: float | None = Field(default=None, ge=0, le=50)
    supportMonths: int | None = Field(default=None, ge=0, le=120)


class LoanConfig(_Doc):
    asOf: str
    minDownPaymentPercent: float = Rate
    maxDownPaymentPercent: float = Rate
    downPaymentStep: float = Field(gt=0, le=100)
    terms: list[int] = Field(min_length=1)
    banks: list[Bank] = Field(min_length=1)
    packages: list[LoanPackage] = Field(min_length=1)

    @model_validator(mode="after")
    def _range(self) -> "LoanConfig":
        if self.minDownPaymentPercent > self.maxDownPaymentPercent:
            raise ValueError("Trả trước tối thiểu lớn hơn tối đa")
        return self


SETTINGS_MODELS: dict[str, type[_Doc]] = {"fees": FeeConfig, "loans": LoanConfig}


class Catalog(BaseModel):
    vehicles: list[CatalogVehicle]
    provinces: list[CatalogProvince]
    locations: list[CatalogLocation]
    fees: FeeConfig
    loans: LoanConfig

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


def _read(path: Path) -> dict[str, Any]:
    data = json.loads(path.read_text(encoding="utf-8"))
    data.pop("$comment", None)
    return data


def _items(path: Path) -> list[dict[str, Any]]:
    return _read(path)["items"]


def load_catalog(directory: Path | None = None) -> Catalog:
    base = directory or get_settings().catalog_dir
    return Catalog(
        vehicles=_items(base / "vehicles.json"),
        provinces=_items(base / "provinces.json"),
        locations=_items(base / "locations.json"),
        fees=_read(base / "fees.json"),
        loans=_read(base / "loans.json"),
    )


@lru_cache(maxsize=1)
def catalog() -> Catalog:
    return load_catalog()
