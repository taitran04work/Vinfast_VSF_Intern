import os

# Đặt trước khi import app: Settings và engine được tạo một lần lúc import
os.environ.setdefault("ENV", "test")
os.environ.setdefault("SITE_URL", "http://testserver")
os.environ.setdefault("AUTH_SECRET", "test-secret-test-secret-test-secret-123")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import db  # noqa: E402
from app.main import create_app  # noqa: E402
from app.ratelimit import limiter  # noqa: E402

ORIGIN = {"Origin": "http://testserver"}


@pytest.fixture
def app():
    return create_app()


@pytest.fixture
def client(app):
    limiter.reset()
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="session")
def db_available() -> bool:
    return db.ping()


@pytest.fixture
def requires_db(db_available):
    if not db_available:
        pytest.skip("Không kết nối được PostgreSQL (chạy `docker compose up -d db`)")
