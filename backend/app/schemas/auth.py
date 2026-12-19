import uuid
from datetime import date
from typing import Literal

from pydantic import Field

from app.schemas.common import ApiModel, ApiOut, Email, Password

Locale = Literal["vi", "en"]


class RegisterIn(ApiModel):
    name: str = Field(min_length=2, max_length=100)
    email: Email
    password: Password
    confirm_password: str
    consent: bool  # bắt buộc true (F-03); kiểm tra ở router để trả mã consentRequired
    newsletter: bool = False
    locale: Locale = "vi"


class LoginIn(ApiModel):
    email: Email
    password: str = Field(min_length=1, max_length=200)
    remember: bool = False


class ForgotPasswordIn(ApiModel):
    email: Email
    locale: Locale = "vi"


class ForgotPasswordOut(ApiOut):
    message: str
    # Chỉ có khi ENV != production: bản demo không gửi email thật (SPEC §6.4, §9)
    reset_url: str | None = None


class ResetPasswordIn(ApiModel):
    token: str = Field(min_length=20, max_length=200)
    password: Password
    confirm_password: str


class ChangePasswordIn(ApiModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: Password
    confirm_password: str


class UserOut(ApiOut):
    id: uuid.UUID
    name: str
    email: str
    phone: str | None
    birth_date: date | None
    address: str | None
    role: str
    newsletter: bool


class OkOut(ApiOut):
    ok: bool = True
