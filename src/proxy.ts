import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Next 16: "middleware" đã đổi tên thành "proxy".
// Chuyển "/" và các URL thiếu tiền tố ngôn ngữ về /vi/...
export default createMiddleware(routing);

export const config = {
  // Bỏ qua API, file nội bộ của Next, và mọi đường dẫn có đuôi file (ảnh, model 3D, pdf...)
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
