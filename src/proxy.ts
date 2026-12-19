import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { isContentSlug } from "./lib/content-registry";

// Next 16: "middleware" đã đổi tên thành "proxy".
// Chuyển "/" và các URL thiếu tiền tố ngôn ngữ về /vi/...
const intl = createMiddleware(routing);

const CONTENT_ROUTE = /^\/(vi|en)\/(hau-mai|pin-tram-sac)\/([^/]+)\/?$/;
// Trang cần đăng nhập (SPEC §6.5). Ở đây chỉ lọc sơ bộ theo cookie; API mới là nơi kiểm tra quyền thật.
const PROTECTED_ROUTE = /^\/(vi|en)\/(tai-khoan|admin)(\/|$)/;
const SESSION_COOKIE = "vf_session";

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const protectedMatch = pathname.match(PROTECTED_ROUTE);
  if (protectedMatch && !request.cookies.has(SESSION_COOKIE)) {
    // Về trang chủ, mở modal đăng nhập (F-03), đăng nhập xong quay lại đúng trang
    const url = request.nextUrl.clone();
    url.pathname = `/${protectedMatch[1]}`;
    url.search = `?login=1&next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  // Trang nội dung không có trong danh sách: Cache Components đã gửi khung trang (200) trước khi
  // page kịp gọi notFound(), nên chặn ở đây và chuyển sang route 404 để trả đúng mã 404.
  // Xem docs/app/api-reference/file-conventions/loading.md#status-codes
  const match = pathname.match(CONTENT_ROUTE);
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
