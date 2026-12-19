"""Kết nối PostgreSQL bằng SQLAlchemy 2.0 (đồng bộ, SPEC §6.2)."""

from collections.abc import Iterator

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.config import get_settings

engine = create_engine(
    get_settings().database_url,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=5,
    # DB không trả lời thì báo lỗi nhanh, để /health trả 503 thay vì treo
    connect_args={"connect_timeout": 2, "options": "-c statement_timeout=10000"},
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """Dependency: mỗi request một session, tự đóng khi xong."""
    with SessionLocal() as session:
        yield session


def ping() -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
