"""Đặt cọc ô tô / xe máy (F-20, SPEC §6.7–6.8).

Giá luôn tính lại trên server; voucher trừ lượt trong cùng transaction với lệnh tạo đơn; thanh toán giả lập
cập nhật có điều kiện (status='pending') nên bấm hai lần không thanh toán hai lần.
"""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import current_user
from app.errors import ApiError
from app.models import BatteryOption, Color, Location, Order, User, Variant, VehicleModel, Voucher
from app.ratelimit import enforce
from app.schemas.common import mask_id_number
from app.schemas.orders import (
    MockPaymentIn,
    OrderCreateIn,
    OrderOut,
    QuoteOut,
    SelectionIn,
    VoucherValidateIn,
    VoucherValidateOut,
)
from app.services.orders import PAYMENT_WINDOW, is_expired, new_order_code
from app.services.pricing import PriceBreakdown, VoucherTerms, compute_price

router = APIRouter(tags=["orders"])

SHOWROOM_TYPE = {"car": "showroom_car", "scooter": "showroom_scooter", "bus": "showroom_car"}


def _invalid(fields: dict[str, str]) -> ApiError:
    return ApiError(400, "invalidInput", "Dữ liệu không hợp lệ", fields)


# --- Lựa chọn xe và giá ---


class Selection:
    def __init__(
        self,
        model: VehicleModel,
        variant: Variant,
        exterior: Color,
        interior: Color | None,
        battery: BatteryOption | None,
    ) -> None:
        self.model, self.variant, self.exterior, self.interior, self.battery = (
            model,
            variant,
            exterior,
            interior,
            battery,
        )

    def price(self, voucher: Voucher | None = None) -> PriceBreakdown:
        terms = VoucherTerms(voucher.type, voucher.discount, voucher.max_discount) if voucher else None
        return compute_price(
            variant_price=self.variant.price,
            color_surcharge=self.exterior.surcharge,
            battery_delta=self.battery.price_delta if self.battery else 0,
            voucher=terms,
        )


def resolve_selection(db: Session, sel: SelectionIn) -> Selection:
    """Phiên bản, màu, pin phải thuộc đúng mẫu xe đang bán."""
    model = db.scalar(select(VehicleModel).where(VehicleModel.slug == sel.model_slug, VehicleModel.active))
    if model is None:
        raise _invalid({"modelSlug": "invalidChoice"})
    variant = next((v for v in model.variants if v.slug == sel.variant_slug), None)
    exterior = next((c for c in model.colors if c.type == "exterior" and c.slug == sel.exterior_slug), None)
    interiors = [c for c in model.colors if c.type == "interior"]
    interior = next((c for c in interiors if c.slug == sel.interior_slug), None)
    fields = {}
    if variant is None:
        fields["variantSlug"] = "invalidChoice"
    if exterior is None:
        fields["exteriorSlug"] = "invalidChoice"
    if interiors and interior is None:
        fields["interiorSlug"] = "invalidChoice"

    battery = None
    if model.battery_options:
        battery = next((b for b in model.battery_options if b.kind == (sel.battery or "included")), None)
        if battery is None:
            fields["battery"] = "invalidChoice"
    elif sel.battery not in (None, "included"):
        fields["battery"] = "invalidChoice"
    if fields:
        raise _invalid(fields)
    assert variant is not None and exterior is not None  # noqa: S101 - đã kiểm tra ở trên
    return Selection(model, variant, exterior, interior, battery)


# --- Voucher ---


def check_voucher(db: Session, code: str, model_slug: str, *, lock: bool = False) -> Voucher:
    stmt = select(Voucher).where(Voucher.code == code.strip().upper())
    voucher = db.scalar(stmt.with_for_update() if lock else stmt)
    now = datetime.now(UTC)
    if voucher is None or not voucher.active:
        raise _invalid({"voucherCode": "voucherInvalid"})
    if not (voucher.valid_from <= now <= voucher.valid_to):
        raise _invalid({"voucherCode": "voucherExpired"})
    if voucher.model_slugs and model_slug not in voucher.model_slugs:
        raise _invalid({"voucherCode": "voucherNotApplicable"})
    if voucher.usage_limit is not None and voucher.used_count >= voucher.usage_limit:
        raise _invalid({"voucherCode": "voucherExhausted"})
    return voucher


def _release_voucher(db: Session, code: str | None) -> None:
    if code:
        db.execute(
            update(Voucher)
            .where(Voucher.code == code, Voucher.used_count > 0)
            .values(used_count=Voucher.used_count - 1)
        )


# --- Đơn ---


def _expire_if_needed(db: Session, order: Order) -> None:
    """Đơn pending quá 15 phút -> cancelled, hoàn lượt voucher (xét khi đọc, không cần job nền)."""
    now = datetime.now(UTC)
    if not is_expired(order.status, order.expires_at, now):
        return
    changed = db.execute(
        update(Order).where(Order.id == order.id, Order.status == "pending").values(status="cancelled")
    ).rowcount
    if changed:
        _release_voucher(db, order.voucher_code)
    db.commit()
    db.refresh(order)


def _own_order(db: Session, user: User, code: str) -> Order:
    order = db.scalar(select(Order).where(Order.code == code, Order.user_id == user.id))
    if order is None:
        # Đơn của người khác cũng trả 404, không lộ là đơn có tồn tại (SPEC §6.5)
        raise ApiError(404, "notFound", "Không tìm thấy đơn")
    _expire_if_needed(db, order)
    return order


def to_out(order: Order) -> OrderOut:
    return OrderOut.model_validate(
        {
            "id": order.id,
            "code": order.code,
            "status": order.status,
            "model": order.model,
            "variant": order.variant,
            "ext_color": order.ext_color,
            "int_color": order.int_color,
            "battery": order.battery_option.kind if order.battery_option else None,
            "customer_type": order.customer_type,
            "full_name": order.full_name,
            "phone": order.phone,
            "id_number_masked": order.id_number_masked,
            "email": order.email,
            "company_name": order.company_name,
            "tax_code": order.tax_code,
            "province_code": order.province_code,
            "showroom": order.showroom,
            "voucher_code": order.voucher_code,
            "promotion_code": order.promotion_code,
            "sales_code": order.sales_code,
            "price": order.price_breakdown,
            "total_price": order.total_price,
            "deposit_amount": order.deposit_amount,
            "payment_method": order.payment_method,
            "expires_at": order.expires_at,
            "paid_at": order.paid_at,
            "created_at": order.created_at,
        }
    )


@router.post("/orders/quote", response_model=QuoteOut)
def quote(body: SelectionIn, db: Session = Depends(get_db)) -> QuoteOut:
    """Giá theo lựa chọn (không có voucher), để kiểm tra số hiển thị ở bước 1."""
    sel = resolve_selection(db, body)
    return QuoteOut.model_validate(
        {"price": sel.price().to_json(), "deposit_amount": sel.model.deposit_amount}
    )


@router.post("/vouchers/validate", response_model=VoucherValidateOut)
def validate_voucher(
    body: VoucherValidateIn, user: User = Depends(current_user), db: Session = Depends(get_db)
) -> VoucherValidateOut:
    """Chỉ xem trước (bước 2). Lúc tạo đơn kiểm tra lại và mới trừ lượt."""
    enforce(f"voucher:{user.id}", limit=10, window=60)
    sel = resolve_selection(db, body)
    voucher = check_voucher(db, body.code, sel.model.slug)
    price = sel.price(voucher)
    return VoucherValidateOut.model_validate(
        {"code": voucher.code, "discount": price.discount, "price": price.to_json()}
    )


@router.post("/orders", response_model=OrderOut, status_code=201)
def create_order(
    body: OrderCreateIn, user: User = Depends(current_user), db: Session = Depends(get_db)
) -> OrderOut:
    enforce(f"create_order:{user.id}", limit=10, window=3600)
    fields = {}
    if not body.accept_terms:
        fields["acceptTerms"] = "termsRequired"
    if body.customer_type == "business":
        if not (body.company_name or "").strip():
            fields["companyName"] = "required"
        if not body.tax_code:
            fields["taxCode"] = "required"
    if fields:
        raise _invalid(fields)

    sel = resolve_selection(db, body)
    showroom = db.scalar(select(Location).where(Location.slug == body.showroom_slug))
    if showroom is None or showroom.province_code != body.province_code:
        raise _invalid({"showroomSlug": "invalidChoice"})
    if showroom.type != SHOWROOM_TYPE[sel.model.type]:
        raise _invalid({"showroomSlug": "invalidChoice"})

    voucher = None
    if body.voucher_code:
        voucher = check_voucher(db, body.voucher_code, sel.model.slug, lock=True)
        # Trừ lượt có điều kiện, cùng transaction với lệnh tạo đơn: hai người không dùng được lượt cuối cùng lúc
        taken = db.execute(
            update(Voucher)
            .where(
                Voucher.code == voucher.code,
                (Voucher.usage_limit.is_(None)) | (Voucher.used_count < Voucher.usage_limit),
            )
            .values(used_count=Voucher.used_count + 1)
        ).rowcount
        if not taken:
            db.rollback()
            raise ApiError(
                409, "voucherExhausted", "Mã ưu đãi đã hết lượt", {"voucherCode": "voucherExhausted"}
            )

    now = datetime.now(UTC)
    code = new_order_code(now)
    for _ in range(3):
        if not db.scalar(select(Order.id).where(Order.code == code)):
            break
        code = new_order_code(now)

    price = sel.price(voucher)
    is_business = body.customer_type == "business"
    order = Order(
        code=code,
        user_id=user.id,
        model_id=sel.model.id,
        variant_id=sel.variant.id,
        ext_color_id=sel.exterior.id,
        int_color_id=sel.interior.id if sel.interior else None,
        battery_option_id=sel.battery.id if sel.battery else None,
        customer_type=body.customer_type,
        full_name=body.full_name.strip(),
        phone=body.phone,
        id_number_masked=mask_id_number(body.id_number),
        email=body.email,
        company_name=body.company_name.strip() if is_business and body.company_name else None,
        tax_code=body.tax_code if is_business else None,
        province_code=body.province_code,
        showroom_id=showroom.id,
        promotion_code=body.promotion_code,
        voucher_code=voucher.code if voucher else None,
        sales_code=body.sales_code,
        price_breakdown=price.to_json(),
        total_price=price.total,
        deposit_amount=sel.model.deposit_amount,
        payment_method=body.payment_method,
        status="pending",
        expires_at=now + PAYMENT_WINDOW,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return to_out(order)


@router.get("/orders", response_model=list[OrderOut])
def list_orders(user: User = Depends(current_user), db: Session = Depends(get_db)) -> list[OrderOut]:
    orders = db.scalars(select(Order).where(Order.user_id == user.id).order_by(Order.created_at.desc())).all()
    for order in orders:
        _expire_if_needed(db, order)
    return [to_out(o) for o in orders]


@router.get("/orders/{code}", response_model=OrderOut)
def get_order(code: str, user: User = Depends(current_user), db: Session = Depends(get_db)) -> OrderOut:
    return to_out(_own_order(db, user, code))


@router.post("/orders/{code}/mock-payment", response_model=OrderOut)
def mock_payment(
    code: str, body: MockPaymentIn, user: User = Depends(current_user), db: Session = Depends(get_db)
) -> OrderOut:
    """Cổng thanh toán giả lập: chỉ đơn pending, chưa hết hạn, của chính mình mới đổi trạng thái."""
    now = datetime.now(UTC)
    success = body.outcome == "success"
    changed = db.execute(
        update(Order)
        .where(
            Order.code == code, Order.user_id == user.id, Order.status == "pending", Order.expires_at > now
        )
        .values(status="paid" if success else "failed", paid_at=now if success else None)
    ).rowcount
    db.commit()
    order = _own_order(db, user, code)  # 404 nếu không phải đơn của mình; huỷ nếu đã quá hạn
    if not changed:
        raise ApiError(409, "orderNotPending", "Đơn không còn chờ thanh toán")
    db.refresh(order)
    return to_out(order)


@router.post("/orders/{code}/retry", response_model=OrderOut)
def retry_payment(code: str, user: User = Depends(current_user), db: Session = Depends(get_db)) -> OrderOut:
    """Đơn thanh toán thất bại quay lại chờ thanh toán, thêm 15 phút."""
    changed = db.execute(
        update(Order)
        .where(Order.code == code, Order.user_id == user.id, Order.status == "failed")
        .values(status="pending", expires_at=datetime.now(UTC) + PAYMENT_WINDOW)
    ).rowcount
    db.commit()
    order = _own_order(db, user, code)
    if not changed:
        raise ApiError(409, "orderNotRetryable", "Chỉ thử lại được đơn thanh toán thất bại")
    db.refresh(order)
    return to_out(order)
