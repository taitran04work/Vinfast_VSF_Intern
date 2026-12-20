"""Một định dạng lỗi cho mọi response (SPEC §6.6):

    { "error": { "code": "...", "message": "...", "fields": { "<trường camelCase>": "<mã lỗi>" } } }

Client dịch `code` và từng mã trong `fields` qua messages/{vi,en}.json.
"""

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

log = logging.getLogger("app")

# Mã lỗi Pydantic có sẵn -> mã lỗi của ta. Lỗi do ta tự raise (PydanticCustomError) đã mang sẵn mã.
_PYDANTIC_CODES = {
    "missing": "required",
    "string_too_short": "tooShort",
    "string_too_long": "tooLong",
    "too_short": "tooShort",
    "too_long": "tooLong",
    "extra_forbidden": "unknownField",
    "greater_than": "outOfRange",
    "greater_than_equal": "outOfRange",
    "less_than": "outOfRange",
    "less_than_equal": "outOfRange",
    "literal_error": "invalidChoice",
    "enum": "invalidChoice",
}

_HTTP_CODES = {
    400: "badRequest",
    401: "unauthorized",
    403: "forbidden",
    404: "notFound",
    405: "methodNotAllowed",
    409: "conflict",
    413: "payloadTooLarge",
    415: "unsupportedMediaType",
    429: "rateLimited",
}


class ApiError(Exception):
    """Lỗi nghiệp vụ có chủ đích: raise ApiError(409, "voucherExhausted", "...")."""

    def __init__(
        self,
        status: int,
        code: str,
        message: str = "",
        fields: dict[str, str] | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(message or code)
        self.status = status
        self.code = code
        self.message = message or code
        self.fields = fields
        self.headers = headers


def error_body(code: str, message: str, fields: dict[str, str] | None = None) -> dict[str, Any]:
    error: dict[str, Any] = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return {"error": error}


def _field_name(loc: tuple[Any, ...]) -> str:
    # loc dạng ("body", "fullName") hoặc ("query", "page"); lấy phần tên trường cuối cùng.
    # Bỏ chỉ số mảng và tag của union có phân biệt (đặt tiền tố "@", vd schemas/bookings.py)
    names = [str(p) for p in loc[1:] if not isinstance(p, int) and not str(p).startswith("@")]
    names = names or [str(loc[-1])]
    return ".".join(names)


def validation_fields(exc: RequestValidationError) -> dict[str, str]:
    fields: dict[str, str] = {}
    for err in exc.errors():
        kind = err.get("type", "")
        if kind == "json_invalid":
            fields["_body"] = "invalidJson"
            continue
        code = _PYDANTIC_CODES.get(kind)
        if code is None:
            # Lỗi PydanticCustomError: type chính là mã ta đặt (vd "phoneInvalid"); còn lại gom về "invalid"
            code = kind if kind[:1].islower() and "_" not in kind else "invalid"
        fields.setdefault(_field_name(tuple(err.get("loc", ()))), code)
    return fields


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(
            error_body(exc.code, exc.message, exc.fields), status_code=exc.status, headers=exc.headers
        )

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        return JSONResponse(
            error_body("invalidInput", "Dữ liệu không hợp lệ", validation_fields(exc)), status_code=400
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = _HTTP_CODES.get(exc.status_code, "error")
        message = exc.detail if isinstance(exc.detail, str) else code
        return JSONResponse(error_body(code, message), status_code=exc.status_code, headers=exc.headers)

    @app.exception_handler(Exception)
    async def _unexpected(request: Request, exc: Exception) -> JSONResponse:
        log.exception("unhandled_error", extra={"path": request.url.path})
        return JSONResponse(error_body("internalError", "Đã có lỗi xảy ra"), status_code=500)
