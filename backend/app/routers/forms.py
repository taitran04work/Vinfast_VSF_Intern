"""Form công khai: lead (F-04), liên hệ (F-44), nhận tin (F-02). SPEC §6.8, §6.9.

Cả ba dùng chung giới hạn 5 lần / 10 phút theo IP. Ô bẫy `website` có giá trị thì bỏ qua nhưng vẫn trả 201,
để bot không biết mình bị chặn.
"""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.errors import ApiError
from app.models import Lead, Province, VehicleModel
from app.ratelimit import rate_limit
from app.schemas.forms import ContactIn, CreatedOut, LeadIn, NewsletterIn
from app.services.marketing import subscribe

router = APIRouter(tags=["forms"], dependencies=[Depends(rate_limit("public_form", 5, 600))])

CREATED = CreatedOut()


def _clean(v: str | None) -> str | None:
    return (v or "").strip() or None


@router.post("/leads", response_model=CreatedOut, status_code=201)
def create_lead(body: LeadIn, db: Session = Depends(get_db)) -> CreatedOut:
    if body.website:
        return CREATED
    fields: dict[str, str] = {}
    if not body.consent:
        fields["consent"] = "consentRequired"
    if (
        body.model_slug
        and db.scalar(select(VehicleModel.id).where(VehicleModel.slug == body.model_slug)) is None
    ):
        fields["modelSlug"] = "invalidChoice"
    if body.province_code and db.get(Province, body.province_code) is None:
        fields["provinceCode"] = "invalidChoice"
    if fields:
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", fields)

    extra = {
        "provinceCode": body.province_code,
        "purchaseTime": _clean(body.purchase_time),
        "paymentMethod": _clean(body.payment_method),
        "note": _clean(body.note),
    }
    db.add(
        Lead(
            source=body.source or "/",
            locale=body.locale,
            full_name=body.full_name.strip(),
            phone=body.phone,
            email=body.email,
            model_slug=body.model_slug or None,
            payload={"kind": "lead", **{k: v for k, v in extra.items() if v}},
        )
    )
    db.commit()
    return CREATED


@router.post("/contact", response_model=CreatedOut, status_code=201)
def create_contact(body: ContactIn, db: Session = Depends(get_db)) -> CreatedOut:
    """Liên hệ lưu chung bảng leads (payload.kind = "contact") để admin xem một chỗ."""
    if body.website:
        return CREATED
    # Kênh nào thì bắt buộc thông tin của kênh đó
    if body.channel == "email" and not body.email:
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", {"email": "required"})
    if body.channel == "phone" and not body.phone:
        raise ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", {"phone": "required"})

    db.add(
        Lead(
            source=body.source or "/",
            locale=body.locale,
            full_name=_clean(body.full_name) or "",
            phone=body.phone or "",
            email=body.email,
            payload={"kind": "contact", "channel": body.channel, "message": body.message.strip()},
        )
    )
    if body.newsletter and body.email:
        subscribe(db, body.email, locale=body.locale, source=body.source or "/")
    db.commit()
    return CREATED


@router.post("/newsletter", response_model=CreatedOut, status_code=201)
def create_subscription(body: NewsletterIn, db: Session = Depends(get_db)) -> CreatedOut:
    """Email đã đăng ký vẫn trả thành công, không lộ email nào đã có."""
    if body.website:
        return CREATED
    subscribe(db, body.email, locale=body.locale, source=body.source or "/")
    db.commit()
    return CREATED
