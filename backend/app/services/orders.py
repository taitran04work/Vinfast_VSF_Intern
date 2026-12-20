"""Mã đơn và trạng thái đơn đặt cọc (SPEC §6.8). Hàm thuần, không đụng DB.

pending ──mock-payment(success)──▶ paid
   │  └──mock-payment(failure)──▶ failed ──retry──▶ pending
   └──quá expires_at (15 phút)──▶ cancelled   (xét khi đọc đơn, không cần job nền)
"""

import secrets
from datetime import datetime, timedelta

from app.schemas.common import VN_TZ

PAYMENT_WINDOW = timedelta(minutes=15)
# Base32 bỏ ký tự dễ nhầm 0 O 1 I
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

# Chuyển trạng thái hợp lệ: (trạng thái hiện tại, sự kiện) -> trạng thái mới
TRANSITIONS: dict[tuple[str, str], str] = {
    ("pending", "pay_success"): "paid",
    ("pending", "pay_failure"): "failed",
    ("pending", "expire"): "cancelled",
    ("failed", "retry"): "pending",
}


def new_order_code(now: datetime, *, rand: str | None = None) -> str:
    """VF + yyMMdd (giờ Việt Nam) + "-" + 4 ký tự, vd VF261220-K7Q2."""
    suffix = rand or "".join(secrets.choice(CODE_ALPHABET) for _ in range(4))
    return f"VF{now.astimezone(VN_TZ):%y%m%d}-{suffix}"


def next_status(current: str, event: str) -> str | None:
    """Trạng thái mới, hoặc None nếu sự kiện không hợp lệ ở trạng thái hiện tại."""
    return TRANSITIONS.get((current, event))


def is_expired(status: str, expires_at: datetime, now: datetime) -> bool:
    return status == "pending" and expires_at <= now
