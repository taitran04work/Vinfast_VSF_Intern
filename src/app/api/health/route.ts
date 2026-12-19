import { connection } from "next/server";

/**
 * Health check cho Docker/CI sau khi deploy: GET /api/health -> 200 {"status":"ok"}.
 * connection(): luôn chạy theo request (Cache Components có thể prerender handler không đọc request).
 * T-20: thêm kiểm tra kết nối DB tại đây.
 */
export async function GET() {
  await connection();
  return Response.json({
    status: "ok",
    version: process.env.GIT_SHA ?? "dev",
    uptime: Math.round(process.uptime()),
  });
}
