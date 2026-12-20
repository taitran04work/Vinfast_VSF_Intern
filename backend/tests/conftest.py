"""Cấu hình test.

Test chạy trên DB riêng `vinfast_test` (tự tạo và migrate đến head mỗi lần chạy), không đụng DB dev.
Đổi bằng TEST_DATABASE_URL. Không kết nối được Postgres thì test cần DB tự bỏ qua.
"""

import os

TEST_DB_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://vinfast:vinfast@localhost:5434/vinfast_test"
)
# Đặt trước khi import app: Settings và engine được tạo một lần lúc import
os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["ENV"] = "test"
os.environ["SITE_URL"] = "http://testserver"
os.environ["AUTH_SECRET"] = "test-secret-test-secret-test-secret-123"
os.environ["SEED_DEMO_PASSWORD"] = "Demo1234"
os.environ["SEED_ADMIN_PASSWORD"] = "Admin1234"

from pathlib import Path  # noqa: E402

import psycopg  # noqa: E402
import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402
from sqlalchemy.engine import make_url  # noqa: E402

from app import db  # noqa: E402
from app.main import create_app  # noqa: E402
from app.ratelimit import limiter  # noqa: E402

ORIGIN = {"Origin": "http://testserver"}
BACKEND_DIR = Path(__file__).resolve().parents[1]

# Bảng giao dịch: xoá sạch giữa các test cần DB (danh mục giữ lại, seed một lần cho cả phiên)
TRANSACTIONAL_TABLES = [
    "orders",
    "bookings",
    "support_tickets",
    "password_reset_tokens",
    "leads",
    "subscribers",
    "users",
]


def _prepare_database() -> bool:
    url = make_url(TEST_DB_URL)
    admin = url.set(drivername="postgresql", database="postgres").render_as_string(hide_password=False)
    try:
        with psycopg.connect(admin, autocommit=True, connect_timeout=2) as conn:
            exists = conn.execute("SELECT 1 FROM pg_database WHERE datname = %s", (url.database,)).fetchone()
            if not exists:
                conn.execute(f'CREATE DATABASE "{url.database}"')
    except psycopg.OperationalError:
        return False
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    command.upgrade(cfg, "head")
    return True


@pytest.fixture(scope="session")
def db_available() -> bool:
    if not _prepare_database():
        return False
    from app.catalog import load_catalog
    from app.seed import seed_catalog, seed_vouchers

    with db.SessionLocal.begin() as session:
        seed_catalog(session, load_catalog(), reset=True)
        seed_vouchers(session)
    return True


@pytest.fixture
def requires_db(db_available):
    if not db_available:
        pytest.skip("Không kết nối được PostgreSQL (chạy `docker compose up -d db`)")
    with db.engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {', '.join(TRANSACTIONAL_TABLES)} CASCADE"))
        conn.execute(text("UPDATE vouchers SET used_count = 0"))
    yield


@pytest.fixture
def session(requires_db):
    with db.SessionLocal() as s:
        yield s


@pytest.fixture
def app():
    return create_app()


@pytest.fixture
def client(app):
    limiter.reset()
    with TestClient(app) as c:
        yield c
