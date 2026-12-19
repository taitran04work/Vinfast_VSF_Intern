import { notFound } from "next/navigation";

// Mọi URL /vi/... hoặc /en/... không khớp trang nào -> hiện [locale]/not-found.tsx (đã dịch)
export default function CatchAllPage() {
  notFound();
}
