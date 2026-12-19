import type { routing } from "./routing";
import type { formats } from "./formats";
import type messages from "../../messages/vi.json";

// Kiểu chặt cho next-intl: gõ sai key t("...") hoặc tên format sẽ báo lỗi TypeScript.
// vi.json là file chuẩn; en.json phải có đủ key như vi.json (xem scripts/check-messages.mjs).
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
    Formats: typeof formats;
  }
}
