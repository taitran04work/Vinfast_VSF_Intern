"use server";

export type LeadField = "name" | "phone" | "email" | "consent";
export type LeadErrorCode = "nameRequired" | "phoneInvalid" | "emailInvalid" | "consentRequired";

export type LeadValues = { name: string; phone: string; email: string; model: string };

export type LeadState = {
  status: "idle" | "success" | "invalid" | "error";
  errors: Partial<Record<LeadField, LeadErrorCode>>;
  /** Giá trị đã nhập, trả lại để form hiện lại khi lỗi (ui-ux: preserve input after failed submit) */
  values: LeadValues;
};

const EMPTY: LeadValues = { name: "", phone: "", email: "", model: "" };

// Số di động VN: 10 số, bắt đầu bằng 0 (cho phép nhập dấu cách, dấu chấm, gạch ngang hoặc +84)
const PHONE_RE = /^0\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const text = (v: FormDataEntryValue | null, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/**
 * Form "Nhận báo giá" (SPEC F-04). Server Action là endpoint công khai nên kiểm tra lại mọi trường ở đây.
 * Trả mã lỗi theo từng trường, client tự dịch và hiện ngay dưới ô nhập.
 */
export async function submitLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  const values: LeadValues = {
    name: text(formData.get("name"), 100),
    phone: text(formData.get("phone"), 20),
    email: text(formData.get("email"), 254),
    model: text(formData.get("model"), 60),
  };
  const phone = values.phone.replace(/[\s.-]/g, "").replace(/^\+84/, "0");

  const errors: LeadState["errors"] = {};
  if (values.name.length < 2) errors.name = "nameRequired";
  if (!PHONE_RE.test(phone)) errors.phone = "phoneInvalid";
  if (!EMAIL_RE.test(values.email)) errors.email = "emailInvalid";
  if (formData.get("consent") !== "on") errors.consent = "consentRequired";

  if (Object.keys(errors).length > 0) return { status: "invalid", errors, values };

  try {
    // TODO(T-31): lưu Lead { ...values, phone, source: trang hiện tại } vào database + rate-limit (NF-05).
    return { status: "success", errors: {}, values: EMPTY };
  } catch {
    return { status: "error", errors: {}, values };
  }
}
