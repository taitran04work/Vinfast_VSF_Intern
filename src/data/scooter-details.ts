import type { Localized } from "./car-details";

/**
 * Tính năng nổi bật trên trang chi tiết xe máy điện (SPEC F-14). Lấy theo bài giới thiệu Sadie và Rasad
 * trên tinhte.vn ngày 19/11/2026 (tinhte.vn/thread/4194118), nhóm viết lại và dịch. Xe không có ở đây thì
 * trang không hiện khối này.
 */
export type ScooterFeature = {
  icon: "motor" | "battery" | "brake" | "modes" | "trunk" | "screen";
  title: Localized;
  body: Localized;
};

const motor: ScooterFeature = {
  icon: "motor",
  title: { vi: "Động cơ đặt giữa 7.500 W", en: "7,500 W mid-mounted motor" },
  body: {
    vi: "Tốc độ tối đa 100 km/h, tăng tốc 0 - 50 km/h trong chưa đầy 6 giây. Động cơ chống nước IP67.",
    en: "Top speed 100 km/h and 0-50 km/h in under 6 seconds. The motor is IP67 water-resistant.",
  },
};
const battery: ScooterFeature = {
  icon: "battery",
  title: { vi: "Hai pin LFP, tổng 4,6 kWh", en: "Two LFP batteries, 4.6 kWh in total" },
  body: {
    vi: "Hai pin 2,3 kWh chạy song song, chống nước IP68. Cổng sạc ngoài thân xe, cắm sạc không cần mở cốp.",
    en: "Two 2.3 kWh packs run in parallel, rated IP68. The outside port charges without opening the trunk.",
  },
};
const brake: ScooterFeature = {
  icon: "brake",
  title: { vi: "Phanh đĩa, ABS 2 kênh", en: "Disc brakes with 2-channel ABS" },
  body: {
    vi: "Phanh đĩa trước và sau, hỗ trợ khởi hành ngang dốc và số lùi có đèn cảnh báo.",
    en: "Front and rear discs, hill-start assist and a reverse gear with warning lights.",
  },
};
const modes: ScooterFeature = {
  icon: "modes",
  title: { vi: "3 chế độ lái", en: "3 riding modes" },
  body: {
    vi: "Eco, Normal và Sport, kèm phanh tái sinh 4 mức để thu hồi năng lượng khi giảm tốc.",
    en: "Eco, Normal and Sport, plus 4-level regenerative braking that recovers energy as you slow down.",
  },
};

export const scooterFeatures: Record<string, ScooterFeature[]> = {
  rasad: [
    motor,
    battery,
    brake,
    modes,
    {
      icon: "trunk",
      title: { vi: "Cốp 45 lít", en: "45-litre trunk" },
      body: {
        vi: "Khoang chứa đồ rộng dưới yên của dáng maxi-scooter.",
        en: "Roomy under-seat storage in a maxi-scooter body.",
      },
    },
    {
      icon: "screen",
      title: { vi: "Màn hình TFT 7 inch", en: "7-inch TFT display" },
      body: {
        vi: "Kết nối điện thoại và quản lý xe qua ứng dụng.",
        en: "Connects to your phone, with an app to manage the scooter.",
      },
    },
  ],
  sadie: [
    motor,
    battery,
    brake,
    modes,
    {
      icon: "trunk",
      title: { vi: "Cốp 30 lít", en: "30-litre trunk" },
      body: {
        vi: "Đủ chỗ cho mũ bảo hiểm, túi xách hay ba lô.",
        en: "Space for a helmet, handbag or backpack.",
      },
    },
    {
      icon: "screen",
      title: { vi: "Màn hình TFT 5 inch", en: "5-inch TFT display" },
      body: {
        vi: "Kết nối điện thoại và quản lý xe qua ứng dụng.",
        en: "Connects to your phone, with an app to manage the scooter.",
      },
    },
  ],
};
