/**
 * Gửi form công khai lên API (F-04 lead, F-02 nhận tin), SPEC §6.8–6.9. Chạy ở trình duyệt: API giới hạn
 * theo IP người gửi, nên không gửi qua server Next (mọi người sẽ dùng chung một IP).
 *
 * Kiểm tra nhẹ ở client cho phản hồi nhanh; API kiểm tra lại toàn bộ.
 */
import { api } from "@/lib/api/client";

export type LeadField = "name" | "phone" | "email" | "consent";
export type LeadErrorCode = "nameRequired" | "phoneInvalid" | "emailInvalid" | "consentRequired";
/** Kế hoạch sở hữu xe, lưu trong payload.purchaseTime của lead */
export const PURCHASE_PLANS = ["now", "1-3-months", "later", "undecided"] as const;
export type LeadValues = {
  name: string;
  phone: string;
  email: string;
  model: string;
  province: string;
  plan: string;
};
export type FormStatus = "idle" | "success" | "invalid" | "error" | "rateLimited";

export type LeadState = {
  status: FormStatus;
  errors: Partial<Record<LeadField, LeadErrorCode>>;
  /** Giá trị đã nhập, giữ lại để form hiện lại khi lỗi */
  values: LeadValues;
};

export type NewsletterState = { status: FormStatus; email: string };

const PHONE_RE = /^0\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EMPTY_LEAD: LeadValues = {
  name: "",
  phone: "",
  email: "",
  model: "",
  province: "",
  plan: "",
};

const text = (v: FormDataEntryValue | null, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** Trang đang gửi form, lưu vào Lead.source để biết lead đến từ đâu */
const currentPath = () => (typeof window === "undefined" ? "/" : window.location.pathname);
const currentLocale = () => (currentPath().startsWith("/en") ? "en" : "vi");

export async function submitLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  const values: LeadValues = {
    name: text(formData.get("name"), 100),
    phone: text(formData.get("phone"), 20),
    email: text(formData.get("email"), 254),
    model: text(formData.get("model"), 60),
    province: text(formData.get("province"), 40),
    plan: text(formData.get("plan"), 40),
  };
  const phone = values.phone.replace(/[\s.-]/g, "").replace(/^\+84/, "0");
  const consent = formData.get("consent") === "on";

  const errors: LeadState["errors"] = {};
  if (values.name.length < 2) errors.name = "nameRequired";
  if (!PHONE_RE.test(phone)) errors.phone = "phoneInvalid";
  if (!EMAIL_RE.test(values.email)) errors.email = "emailInvalid";
  if (!consent) errors.consent = "consentRequired";
  if (Object.keys(errors).length > 0) return { status: "invalid", errors, values };

  const res = await api("/leads", {
    method: "POST",
    json: {
      fullName: values.name,
      phone,
      email: values.email,
      modelSlug: values.model || null,
      provinceCode: values.province || null,
      purchaseTime: values.plan || null,
      consent,
      website: text(formData.get("website"), 255) || null,
      source: currentPath(),
      locale: currentLocale(),
    },
  });
  if (res.ok) return { status: "success", errors: {}, values: EMPTY_LEAD };
  if (res.status === 429) return { status: "rateLimited", errors: {}, values };
  if (res.status === 400 && res.error.fields) {
    // Mã lỗi của API -> mã lỗi form đang dịch
    const f = res.error.fields;
    const mapped: LeadState["errors"] = {};
    if (f.fullName) mapped.name = "nameRequired";
    if (f.phone) mapped.phone = "phoneInvalid";
    if (f.email) mapped.email = "emailInvalid";
    if (f.consent) mapped.consent = "consentRequired";
    if (Object.keys(mapped).length > 0) return { status: "invalid", errors: mapped, values };
  }
  return { status: "error", errors: {}, values };
}

export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const email = text(formData.get("email"), 254).toLowerCase();
  if (!EMAIL_RE.test(email)) return { status: "invalid", email };

  const res = await api("/newsletter", {
    method: "POST",
    json: {
      email,
      website: text(formData.get("website"), 255) || null,
      source: currentPath(),
      locale: currentLocale(),
    },
  });
  if (res.ok) return { status: "success", email: "" };
  if (res.status === 429) return { status: "rateLimited", email };
  if (res.status === 400) return { status: "invalid", email };
  return { status: "error", email };
}
