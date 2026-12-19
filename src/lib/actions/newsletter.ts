"use server";

export type NewsletterState = {
  status: "idle" | "success" | "invalid" | "error";
  /** Giữ lại email đã nhập để hiện lại khi lỗi (ui-ux: preserve input after failed submit) */
  email: string;
};

// Đủ chặt cho form nhận tin: có @, có tên miền với dấu chấm, không khoảng trắng
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Đăng ký nhận tin ở footer (SPEC F-02).
 * Server Action là endpoint công khai nên kiểm tra lại dữ liệu ở đây, không tin client.
 * Trả mã trạng thái, client tự dịch ra câu thông báo theo ngôn ngữ đang xem.
 */
export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";

  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return { status: "invalid", email };
  }

  try {
    // TODO(T-20): lưu vào bảng Subscriber (unique theo email) khi đã có Prisma.
    // TODO(T-21): thêm rate-limit theo IP như các form khác (NF-05).
    return { status: "success", email: "" };
  } catch {
    return { status: "error", email };
  }
}
