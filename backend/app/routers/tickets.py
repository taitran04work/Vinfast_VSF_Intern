"""Yêu cầu hỗ trợ (F-43, SPEC §6.8).

POST nhận multipart: các trường của TicketIn (tên camelCase) và tối đa 1 file `attachment` (JPG/PNG/PDF, ≤ 5 MB,
kiểm tra cả đuôi file lẫn magic bytes). File lưu trong UPLOAD_DIR với tên ngẫu nhiên, chỉ chủ ticket hoặc admin
tải được.
"""

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.datastructures import UploadFile

from app.config import get_settings
from app.db import get_db
from app.deps import current_user
from app.errors import ApiError, validation_fields
from app.models import Location, Province, SupportTicket, User
from app.ratelimit import enforce
from app.schemas.tickets import SUBJECT_LOCATION_TYPES, TicketIn, TicketOut

router = APIRouter(prefix="/support-tickets", tags=["support"])

MAX_ATTACHMENT = 5 * 1024 * 1024
# Đuôi file -> (chữ ký đầu file, media type)
ATTACHMENT_TYPES = {
    ".jpg": (b"\xff\xd8\xff", "image/jpeg"),
    ".jpeg": (b"\xff\xd8\xff", "image/jpeg"),
    ".png": (b"\x89PNG\r\n\x1a\n", "image/png"),
    ".pdf": (b"%PDF-", "application/pdf"),
}


def _invalid(fields: dict[str, str]) -> ApiError:
    return ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", fields)


def _parse(form: dict[str, str]) -> TicketIn:
    # Ô bỏ trống trong form gửi lên chuỗi rỗng: coi như không có
    data = {k: v for k, v in form.items() if v.strip()}
    try:
        return TicketIn.model_validate(data)
    except ValidationError as exc:
        errors = [{**e, "loc": ("body", *e["loc"])} for e in exc.errors()]
        raise _invalid(validation_fields(RequestValidationError(errors))) from None


async def _read_attachment(file: UploadFile) -> tuple[bytes, str]:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ATTACHMENT_TYPES:
        raise _invalid({"attachment": "fileType"})
    data = await file.read(MAX_ATTACHMENT + 1)
    if len(data) > MAX_ATTACHMENT:
        raise _invalid({"attachment": "fileTooLarge"})
    if not data.startswith(ATTACHMENT_TYPES[ext][0]):
        raise _invalid({"attachment": "fileType"})
    return data, ".jpg" if ext == ".jpeg" else ext


@router.post("", response_model=TicketOut, status_code=201)
async def create_ticket(
    request: Request, user: User = Depends(current_user), db: Session = Depends(get_db)
) -> SupportTicket:
    enforce(f"ticket:{user.id}", 10, 3600)
    form = await request.form(max_files=1, max_fields=30)
    fields = {k: v for k, v in form.items() if isinstance(v, str)}
    files = [v for v in form.values() if isinstance(v, UploadFile)]
    body = _parse(fields)

    errors: dict[str, str] = {}
    if body.province_code and db.get(Province, body.province_code) is None:
        errors["provinceCode"] = "invalidChoice"
    location = None
    allowed = SUBJECT_LOCATION_TYPES.get(body.subject)
    if allowed is not None:
        location = (
            db.scalar(select(Location).where(Location.slug == body.location_slug))
            if body.location_slug
            else None
        )
        if location is None:
            errors["locationSlug"] = "required" if not body.location_slug else "invalidChoice"
        elif location.type not in allowed or (
            body.province_code and location.province_code != body.province_code
        ):
            errors["locationSlug"] = "invalidChoice"
    attachment = None
    upload = next((f for f in files if f.filename), None)
    if upload is not None:
        try:
            attachment = await _read_attachment(upload)
        except ApiError as exc:
            errors.update(exc.fields or {})
    if errors:
        raise _invalid(errors)

    path = None
    if attachment:
        upload_dir = get_settings().upload_dir
        upload_dir.mkdir(parents=True, exist_ok=True)
        path = f"{uuid.uuid4().hex}{attachment[1]}"
        (upload_dir / path).write_bytes(attachment[0])

    ticket = SupportTicket(
        user_id=user.id,
        title=body.title.strip(),
        sector=body.sector,
        vehicle=body.vehicle.strip(),
        subject=body.subject,
        province_code=body.province_code,
        location_id=location.id if location else None,
        detail=body.detail.strip(),
        attachment_path=path,
        full_name=body.full_name.strip(),
        phone=body.phone,
        email=body.email,
        contact_channel=body.contact_channel,
        license_plate=body.license_plate,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.get("", response_model=list[TicketOut])
def list_tickets(user: User = Depends(current_user), db: Session = Depends(get_db)) -> list[SupportTicket]:
    return list(
        db.scalars(
            select(SupportTicket)
            .where(SupportTicket.user_id == user.id)
            .order_by(SupportTicket.created_at.desc())
        )
    )


@router.get("/{ticket_id}/attachment")
def download_attachment(
    ticket_id: uuid.UUID, user: User = Depends(current_user), db: Session = Depends(get_db)
) -> FileResponse:
    ticket = db.get(SupportTicket, ticket_id)
    # Không phải chủ ticket thì trả 404 như không tồn tại (không lộ id của người khác)
    if ticket is None or (ticket.user_id != user.id and user.role != "admin") or not ticket.attachment_path:
        raise ApiError(404, "notFound", "Không tìm thấy")
    path = get_settings().upload_dir / ticket.attachment_path
    if not path.is_file():
        raise ApiError(404, "notFound", "Không tìm thấy")
    media_type = ATTACHMENT_TYPES[path.suffix][1]
    return FileResponse(path, media_type=media_type, filename=f"ticket-{ticket.id.hex[:8]}{path.suffix}")
