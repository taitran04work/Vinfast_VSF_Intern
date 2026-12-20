import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentGateway } from "@/components/deposit/payment-gateway";

// Metadata tĩnh: đọc params trong generateMetadata ở route có tham số lúc chạy sẽ chặn prefetch
// (docs/messages/blocking-prerender-metadata-runtime). Trang không cho index nên tiêu đề một ngôn ngữ là đủ.
export const metadata: Metadata = {
  title: "Cổng thanh toán giả lập",
  robots: { index: false },
};

/**
 * Cổng thanh toán giả lập. Mã đơn chỉ biết lúc chạy và đơn thuộc về người đăng nhập, nên toàn bộ phần
 * đơn hàng chạy ở client (đọc mã bằng useParams) trong Suspense; trang không đọc params trên server.
 */
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-12 sm:py-16">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-sm bg-surface" />}>
        <PaymentGateway />
      </Suspense>
    </main>
  );
}
