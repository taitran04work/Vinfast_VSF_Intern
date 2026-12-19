import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { isContentSlug } from "./lib/content-registry";

// Next 16: "middleware" đã đổi tên thành "proxy".
// Chuyển "/" và các URL thiếu tiền tố ngôn ngữ về /vi/...
const intl = createMiddleware(routing);

const CONTENT_ROUTE = /^\/(vi|en)\/(hau-mai|pin-tram-sac)\/([^/]+)\/?$/;

export default function proxy(request: NextRequest) {
  // Trang nội dung không có trong danh sách: Cache Components đã gửi khung trang (200) trước khi
  // page kịp gọi notFound(), nên chặn ở đây và chuyển sang route 404 để trả đúng mã 404.
  // Xem docs/app/api-reference/file-conventions/loading.md#status-codes
  const match = request.nextUrl.pathname.match(CONTENT_ROUTE);
  if (match && !isContentSlug(match[2], match[3])) {
    const url = request.nextUrl.clone();
    url.pathname = `/${match[1]}/404`;
    return NextResponse.rewrite(url);
  }
  return intl(request);
}

export const config = {
  // Bỏ qua API, file nội bộ của Next, và mọi đường dẫn có đuôi file (ảnh, model 3D, pdf...)
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
