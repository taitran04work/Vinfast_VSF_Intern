import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["vi", "en"],
  defaultLocale: "vi",
  // URL luôn có tiền tố: /vi/..., /en/... (SPEC §2)
  localePrefix: "always",
  // Site hướng tới khách Việt Nam: "/" luôn vào /vi, không đoán theo trình duyệt.
  // Người dùng tự đổi sang /en bằng nút chuyển ngôn ngữ.
  localeDetection: false,
});

export type AppLocale = (typeof routing.locales)[number];
