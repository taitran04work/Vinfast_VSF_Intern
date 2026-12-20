"""Form công khai: lead (F-04), liên hệ (F-44), nhận tin (F-02). Ô `website` là bẫy bot (SPEC §6.9)."""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import Field

from app.schemas.auth import Locale
from app.schemas.common import ApiModel, ApiOut, Email, Phone


class _PublicForm(ApiModel):
    locale: Locale = "vi"
    # Đường dẫn trang gửi form, vd. /vi/o-to
    source: str = Field(default="", max_length=255)
    # Honeypot: người thật không thấy ô này nên luôn rỗng
    website: str | None = Field(default=None, max_length=255)


class LeadIn(_PublicForm):
    full_name: str = Field(min_length=2, max_length=100)
    phone: Phone
    email: Email | None = None
    model_slug: str | None = Field(default=None, max_length=60)
    province_code: str | None = Field(default=None, max_length=40)
    purchase_time: str | None = Field(default=None, max_length=40)
    payment_method: str | None = Field(default=None, max_length=40)
    note: str | None = Field(default=None, max_length=1000)
    consent: bool  # phải true; kiểm tra ở router để trả mã consentRequired


class ContactIn(_PublicForm):
    channel: Literal["email", "phone"]
    full_name: str | None = Field(default=None, max_length=100)
    email: Email | None = None
    phone: Phone | None = None
    message: str = Field(min_length=5, max_length=2000)
    newsletter: bool = False


class NewsletterIn(_PublicForm):
    email: Email


class CreatedOut(ApiOut):
    ok: Literal[True] = True


class LeadOut(ApiOut):
    """Dùng cho trang admin."""

    id: uuid.UUID
    source: str
    locale: str
    full_name: str
    phone: str
    email: str | None
    model_slug: str | None
    payload: dict
    created_at: datetime
