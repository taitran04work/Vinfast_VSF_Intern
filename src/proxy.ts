import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import vehiclesFile from "../data/catalog/vehicles.json";
import { isContentSlug } from "./lib/content-registry";

// Next 16: "middleware" đã đổi tên thành "proxy".
// Chuyển "/" và các URL thiếu tiền tố ngôn ngữ về /vi/...
const intl = createMiddleware(routing);

const CONTENT_ROUTE = /^\/(vi|en)\/(hau-mai|pin-tram-sac)\/([^/]+)\/?$/;
// Trang chi tiết ô tô (F-12): slug phải là ô tô đang bán trong danh mục
const CAR_ROUTE = /^\/(vi|en)\/o-to\/([^/]+)\/?$/;
const JSON_CAR_SLUGS = new Set(
  vehiclesFile.items.filter((v) => v.type === "car" && v.active).map((v) => v.slug),
);
// Danh mục do admin sửa trong DB: hỏi API, nhớ 60 giây; API không trả lời thì dùng bản JSON
const SLUG_TTL = 60_000;
let carSlugs: { value: Set<string>; at: number } | null = null;

async function getCarSlugs(): Promise<Set<string>> {
  if (carSlugs && Date.now() - carSlugs.at < SLUG_TTL) return carSlugs.value;
  try {
    const api = process.env.API_INTERNAL_URL ?? "http://localhost:8000";
    const res = await fetch(`${api}/api/v1/catalog`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as {
      vehicles: { slug: string; type: string; active: boolean }[];
    };
    const value = new Set(
      data.vehicles.filter((v) => v.type === "car" && v.active).map((v) => v.slug),
    );
    carSlugs = { value, at: Date.now() };
    return value;
  } catch {
    // Thử lại sau 10 giây, không chặn mọi request khi API tạm lỗi
    carSlugs = { value: carSlugs?.value ?? JSON_CAR_SLUGS, at: Date.now() - SLUG_TTL + 10_000 };
    return carSlugs.value;
  }
}
// Trang cần đăng nhập (SPEC §6.5). Ở đây chỉ lọc sơ bộ theo cookie; API mới là nơi kiểm tra quyền thật.
const PROTECTED_ROUTE = /^\/(vi|en)\/(tai-khoan|admin)(\/|$)/;
const SESSION_COOKIE = "vf_session";

export default async function proxy(request: NextRequest) {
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
  const car = pathname.match(CAR_ROUTE);
  const unknown = match
    ? !isContentSlug(match[2], match[3])
    : car
      ? !(await getCarSlugs()).has(decodeURIComponent(car[2]!))
      : false;
  if (unknown) {
    const url = request.nextUrl.clone();
    url.pathname = `/${(match ?? car)![1]}/404`;
    return NextResponse.rewrite(url);
  }
  return intl(request);
}

export const config = {
  // Bỏ qua API, file nội bộ của Next, và mọi đường dẫn có đuôi file (ảnh, model 3D, pdf...)
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
