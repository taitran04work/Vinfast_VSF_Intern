"""Lớp cơ sở cho schema vào/ra và các kiểu dữ liệu dùng chung (SPEC §6.6)."""

import re
from datetime import date, datetime, timedelta
from typing import Annotated
from zoneinfo import ZoneInfo

from email_validator import EmailNotValidError, validate_email
from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict
from pydantic.alias_generators import to_camel
from pydantic_core import PydanticCustomError

VN_TZ = ZoneInfo("Asia/Ho_Chi_Minh")


class ApiModel(BaseModel):
    """JSON dùng camelCase, Python dùng snake_case; trường thừa bị từ chối."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class ApiOut(BaseModel):
    """Schema trả ra: camelCase, đọc được từ object ORM."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


# --- Kiểu dữ liệu có quy tắc định dạng. Mã lỗi (tham số đầu) là mã client dịch qua messages/*.json ---

PHONE_RE = re.compile(r"^0\d{9}$")
ID_NUMBER_RE = re.compile(r"^\d{12}$")
PLATE_RE = re.compile(r"^\d{2}[A-Z]{1,2}-?\d{3,5}(\.\d{2})?$")
TAX_CODE_RE = re.compile(r"^(\d{10}|\d{13})$")
PASSWORD_RE = re.compile(r"^(?=.*[A-Za-z])(?=.*\d).{8,}$")
MAX_BOOKING_DAYS = 60


def _strip(v: object) -> object:
    return v.strip() if isinstance(v, str) else v


def _phone(v: str) -> str:
    v = re.sub(r"[\s.\-]", "", v)
    if v.startswith("+84"):
        v = "0" + v[3:]
    if not PHONE_RE.match(v):
        raise PydanticCustomError("phoneInvalid", "Số điện thoại không hợp lệ")
    return v


def _id_number(v: str) -> str:
    if not ID_NUMBER_RE.match(v):
        raise PydanticCustomError("idNumberInvalid", "Số CCCD phải gồm 12 chữ số")
    return v


def _plate(v: str) -> str:
    v = v.upper().replace(" ", "")
    if not PLATE_RE.match(v):
        raise PydanticCustomError("plateInvalid", "Biển số không hợp lệ")
    return v


def _tax_code(v: str) -> str:
    if not TAX_CODE_RE.match(v):
        raise PydanticCustomError("taxCodeInvalid", "Mã số thuế gồm 10 hoặc 13 chữ số")
    return v


def _email(v: str) -> str:
    try:
        result = validate_email(v, check_deliverability=False)
    except EmailNotValidError:
        raise PydanticCustomError("emailInvalid", "Email không hợp lệ") from None
    if len(result.normalized) > 254:
        raise PydanticCustomError("emailInvalid", "Email không hợp lệ")
    return result.normalized.lower()


def _password(v: str) -> str:
    if len(v.encode()) > 72:
        raise PydanticCustomError("passwordTooLong", "Mật khẩu quá dài")
    if not PASSWORD_RE.match(v):
        raise PydanticCustomError("passwordWeak", "Mật khẩu tối thiểu 8 ký tự, có chữ và số")
    return v


def today_vn() -> date:
    return datetime.now(VN_TZ).date()


def _booking_date(v: date) -> date:
    today = today_vn()
    if v < today:
        raise PydanticCustomError("dateInPast", "Không chọn được ngày đã qua")
    if v > today + timedelta(days=MAX_BOOKING_DAYS):
        raise PydanticCustomError("dateTooFar", "Chỉ đặt lịch trong 60 ngày tới")
    return v


Email = Annotated[str, BeforeValidator(_strip), AfterValidator(_email)]
Phone = Annotated[str, BeforeValidator(_strip), AfterValidator(_phone)]
IdNumber = Annotated[str, BeforeValidator(_strip), AfterValidator(_id_number)]
LicensePlate = Annotated[str, BeforeValidator(_strip), AfterValidator(_plate)]
TaxCode = Annotated[str, BeforeValidator(_strip), AfterValidator(_tax_code)]
Password = Annotated[str, AfterValidator(_password)]
BookingDate = Annotated[date, AfterValidator(_booking_date)]


def mask_id_number(v: str) -> str:
    """CCCD chỉ lưu dạng che, giữ 4 số cuối (SPEC §1.4, NF-05)."""
    return "*" * (len(v) - 4) + v[-4:]
