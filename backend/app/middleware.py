"""Middleware: gắn request id + ghi log mỗi request, và chặn CSRF cho request ghi (SPEC §6.4, §6.6)."""

import json
import logging
import time
import uuid
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.errors import error_body

log = logging.getLogger("app.request")

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
ALLOWED_BODY_TYPES = ("application/json", "multipart/form-data")

Handler = Callable[[Request], Awaitable[Response]]


def _has_body(request: Request) -> bool:
    length = request.headers.get("content-length")
    return bool(request.headers.get("transfer-encoding")) or (length is not None and length != "0")


def check_csrf(request: Request) -> JSONResponse | None:
    """Request ghi phải đến từ chính site: Origin trùng SITE_URL, body là JSON hoặc multipart.

    Cookie phiên là SameSite=Lax nên trình duyệt đã không gửi cookie cho POST từ site khác; kiểm tra
    Origin chặn thêm các trường hợp còn lại. Next.js gọi từ server phải tự đặt header Origin = SITE_URL.
    """
    if request.method not in UNSAFE_METHODS:
        return None
    if request.headers.get("origin") != get_settings().site_url:
        return JSONResponse(error_body("invalidOrigin", "Yêu cầu không đến từ trang hợp lệ"), status_code=403)
    content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if _has_body(request) and content_type not in ALLOWED_BODY_TYPES:
        return JSONResponse(
            error_body("unsupportedMediaType", "Chỉ nhận JSON hoặc multipart/form-data"), status_code=415
        )
    return None


def install_middleware(app: FastAPI) -> None:
    @app.middleware("http")
    async def _csrf(request: Request, call_next: Handler) -> Response:
        blocked = check_csrf(request)
        return blocked if blocked is not None else await call_next(request)

    # Khai báo sau nên chạy ngoài cùng: log được cả request bị chặn CSRF
    @app.middleware("http")
    async def _request_log(request: Request, call_next: Handler) -> Response:
        request_id = request.headers.get("x-request-id") or uuid.uuid4().hex[:12]
        request.state.request_id = request_id
        start = time.perf_counter()
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        log.info(
            json.dumps(
                {
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "status": response.status_code,
                    "ms": round((time.perf_counter() - start) * 1000, 1),
                }
            )
        )
        return response
