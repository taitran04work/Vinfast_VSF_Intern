"""Điểm vào FastAPI. Chạy dev: `uv run fastapi dev app/main.py` (cổng 8000).

Mọi route nằm dưới /api/v1: Caddy chuyển /api/v1/* vào service này, phần còn lại vào Next.js (SPEC §6.1).
"""

import logging

from fastapi import APIRouter, FastAPI

from app.config import get_settings
from app.errors import install_error_handlers
from app.middleware import install_middleware
from app.routers import (
    admin,
    admin_catalog,
    auth,
    bookings,
    catalog,
    forms,
    health,
    locations,
    me,
    orders,
    tickets,
)

API_PREFIX = "/api/v1"


def create_app() -> FastAPI:
    settings = get_settings()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")

    # Tài liệu API chỉ bật ngoài production (SPEC §6.12). openapi.json dùng cho `npm run api:types`.
    docs = not settings.is_production
    app = FastAPI(
        title="VinFast Web Clone API",
        version="0.1.0",
        docs_url=f"{API_PREFIX}/docs" if docs else None,
        redoc_url=None,
        openapi_url=f"{API_PREFIX}/openapi.json" if docs else None,
    )
    install_error_handlers(app)
    install_middleware(app)

    api = APIRouter(prefix=API_PREFIX)
    for module in (
        health,
        auth,
        me,
        orders,
        bookings,
        locations,
        forms,
        tickets,
        catalog,
        admin,
        admin_catalog,
    ):
        api.include_router(module.router)
    app.include_router(api)
    return app


app = create_app()
