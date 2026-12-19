"""Đăng ký / huỷ nhận tin (SPEC §6.8). Dùng chung cho form footer, đăng ký tài khoản và F-42."""

from datetime import UTC, datetime

from sqlalchemy import update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models import Subscriber


def subscribe(db: Session, email: str, *, locale: str, source: str) -> None:
    """Upsert theo email; đã huỷ trước đó thì đăng ký lại. Không báo email đã tồn tại (không lộ thông tin)."""
    stmt = insert(Subscriber).values(email=email, locale=locale, source=source[:255])
    db.execute(
        stmt.on_conflict_do_update(
            index_elements=["email"],
            set_={"unsubscribed_at": None, "unsubscribe_reason": None, "locale": stmt.excluded.locale},
        )
    )


def unsubscribe(db: Session, email: str, *, reason: str | None) -> None:
    db.execute(
        update(Subscriber)
        .where(Subscriber.email == email, Subscriber.unsubscribed_at.is_(None))
        .values(unsubscribed_at=datetime.now(UTC), unsubscribe_reason=(reason or None) and reason[:255])
    )
