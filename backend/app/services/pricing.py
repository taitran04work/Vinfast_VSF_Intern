"""Tính giá đặt cọc (SPEC §6.8). Hàm thuần, không đụng DB.

    total = giá phiên bản + phụ phí màu ngoại thất + chênh lệch pin − giảm giá voucher   (không âm)

Cùng công thức với previewPrice() ở src/lib/catalog (chỉ để hiển thị); số trong đơn luôn lấy từ đây.
"""

from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class VoucherTerms:
    type: str  # "amount" | "percent"
    discount: int  # VNĐ hoặc %
    max_discount: int | None = None


@dataclass(frozen=True)
class PriceBreakdown:
    variant_price: int
    color_surcharge: int
    battery_delta: int
    subtotal: int
    discount: int
    total: int

    def to_json(self) -> dict[str, int]:
        # Lưu vào Order.price_breakdown và trả cho client: dùng camelCase như mọi JSON khác
        return {
            "variantPrice": self.variant_price,
            "colorSurcharge": self.color_surcharge,
            "batteryDelta": self.battery_delta,
            "subtotal": self.subtotal,
            "discount": self.discount,
            "total": self.total,
        }

    def as_dict(self) -> dict[str, int]:
        return asdict(self)


def voucher_discount(subtotal: int, voucher: VoucherTerms) -> int:
    if voucher.type == "percent":
        amount = subtotal * voucher.discount // 100
        if voucher.max_discount is not None:
            amount = min(amount, voucher.max_discount)
    else:
        amount = voucher.discount
    return max(0, min(amount, subtotal))


def compute_price(
    *, variant_price: int, color_surcharge: int, battery_delta: int, voucher: VoucherTerms | None
) -> PriceBreakdown:
    subtotal = max(0, variant_price + color_surcharge + battery_delta)
    discount = voucher_discount(subtotal, voucher) if voucher else 0
    return PriceBreakdown(
        variant_price=variant_price,
        color_surcharge=color_surcharge,
        battery_delta=battery_delta,
        subtotal=subtotal,
        discount=discount,
        total=subtotal - discount,
    )
