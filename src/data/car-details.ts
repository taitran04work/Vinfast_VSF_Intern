/**
 * Nội dung trang chi tiết ô tô (SPEC F-12, T-14) cho các xe có đủ dữ liệu.
 * Lấy từ trang xe vinfastauto.com ngày 2026-12-20 (/dat-coc-xe-dien-vf3, /dat-coc-xe-vf9): khẩu hiệu,
 * chỉ số theo phiên bản, thông số, khối Diện mạo / Ngoại thất / Nội thất, câu hỏi thường gặp, brochure.
 * Bản tiếng Anh do nhóm dịch. Giá, phiên bản, màu lấy từ data/catalog/vehicles.json (dùng chung với API).
 * Xe không có ở đây vẫn có trang, dựng từ catalog (xem components/car-detail/car-detail-page.tsx).
 */

export type Localized = { vi: string; en: string };

export interface VariantHighlights {
  /** Quãng đường mỗi lần sạc (km) */
  rangeKm: number;
  /** Chuẩn đo quãng đường: NEDC, WLTP */
  rangeStandard: string;
  /** Sạc nhanh 10% - 70% (phút) */
  fastChargeMinutes: number;
}

/** Một dòng thông số. `values` theo slug phiên bản, hoặc `all` khi mọi phiên bản như nhau. */
export interface SpecRow {
  label: Localized;
  values: Record<string, Localized | string>;
}

export interface SpecGroup {
  key: "dimensions" | "battery" | "technology";
  rows: SpecRow[];
}

export interface FeatureCard {
  image: string;
  title: Localized;
  body?: Localized;
}

export interface CarDetail {
  slug: string;
  tagline: Localized;
  hero: { desktop: string; mobile?: string };
  intro: { title: Localized; subtitle: Localized };
  colorsTitle: Localized;
  /** Chỉ số hiển thị cạnh ô chọn màu, theo slug phiên bản trong catalog */
  highlights: Record<string, VariantHighlights>;
  warranty: Localized;
  brochure: string;
  design: { title: Localized; subtitle: Localized; images: string[] };
  exterior: { gallery: string[]; features: FeatureCard[] };
  interior: { title: Localized; subtitle: Localized; images: string[] };
  /** Cột của bảng thông số: slug phiên bản, theo thứ tự hiển thị */
  specColumns: { slug: string; name: string }[];
  specs: SpecGroup[];
  faq: { q: Localized; a: Localized }[];
  closing: string;
}

const yes: Localized = { vi: "Có", en: "Yes" };

const rangeNote = (standard: string): Localized => ({
  vi: `Quãng đường di chuyển được tính toán dựa trên kết quả kiểm định theo quy chuẩn ${standard}. Quãng đường thực tế có thể thấp hơn, tuỳ tốc độ, nhiệt độ, địa hình, thói quen lái, chế độ lái, số hành khách và điều kiện giao thông.`,
  en: `Range is calculated from ${standard} test results. Real-world range may be lower depending on speed, temperature, terrain, driving habits, drive mode, number of passengers and traffic conditions.`,
});

export const carDetails: Record<string, CarDetail> = {
  "vf-3": {
    slug: "vf-3",
    tagline: {
      vi: "Chiếc xe đô thị dành cho thế hệ người Việt mới",
      en: "The city car for a new generation of Vietnamese drivers",
    },
    hero: {
      desktop:
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-anh-bia-chay-cao-toc-desktop.webp",
      mobile:
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-anh-bia-chay-cao-toc-mobile.webp",
    },
    intro: {
      title: { vi: "Xe nhỏ - Giá trị lớn", en: "Small car, big value" },
      subtitle: {
        vi: "Sẵn sàng cho mọi hành trình thường nhật",
        en: "Ready for every everyday journey",
      },
    },
    colorsTitle: { vi: "Tự do sáng tạo, tỏa sáng chất riêng", en: "Create freely, shine your way" },
    highlights: {
      eco: { rangeKm: 215, rangeStandard: "NEDC", fastChargeMinutes: 36 },
      plus: { rangeKm: 215, rangeStandard: "NEDC", fastChargeMinutes: 36 },
    },
    warranty: { vi: "7 năm hoặc 160.000 km", en: "7 years or 160,000 km" },
    brochure: "https://static-cms-prod.vinfastauto.com/statics/shared/16062026-Brochure-VF-3.pdf",
    design: {
      title: { vi: "Định hình phong cách di chuyển đô thị", en: "Defining urban mobility style" },
      subtitle: {
        vi: "Ngôn ngữ thiết kế khác biệt giúp VF 3 luôn thu hút ở bất cứ đâu.",
        en: "A distinctive design language makes VF 3 stand out wherever it goes.",
      },
      images: [
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-ngoai-that-truoc-toa-nha-vang-desktop.webp",
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-ngoai-that-phia-sau-mau-vang-desktop.webp",
      ],
    },
    exterior: {
      gallery: [
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-ngoai-that-mat-truoc-mau-do-do-thi-desktop.webp",
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-ngoai-that-mat-truoc-mau-vang-do-thi-desktop.webp",
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-chay-pho-mat-truoc-mau-vang-desktop.webp",
      ],
      features: [
        {
          image:
            "/images/vinfast/statics/car/vf3/hinh-anh-vinfast-vf3-ngoai-that-chi-tiet-mau-do-desktop.webp",
          title: { vi: "Bán kính quay đầu tối thiểu: 4,5 m", en: "Minimum turning radius: 4.5 m" },
          body: {
            vi: "Dễ dàng quay đầu xe trong không gian đô thị",
            en: "Easy U-turns in tight city streets",
          },
        },
        {
          image:
            "/images/vinfast/statics/car/vf3/hinh-anh-vinfast-vf3-ngoai-that-chi-tiet-mau-vang-desktop.webp",
          title: { vi: "Chiều dài cơ sở: 2.075 mm", en: "Wheelbase: 2,075 mm" },
          body: {
            vi: "Nhỏ gọn, tự tin di chuyển trong phố",
            en: "Compact and confident in town",
          },
        },
        {
          image:
            "/images/vinfast/statics/car/vf3/hinh-anh-vinfast-vf3-ngoai-that-chi-tiet-mau-xanh-mint-desktop.webp",
          title: { vi: "La-zăng 16 inch", en: "16-inch wheels" },
          body: {
            vi: "Tăng khả năng di chuyển trên địa hình đa dạng",
            en: "More capable on varied roads",
          },
        },
      ],
    },
    interior: {
      title: { vi: "Luôn đủ chỗ cho mọi người", en: "Always room for everyone" },
      subtitle: {
        vi: "Không gian được tối ưu để mỗi hành trình đều thoải mái cho bạn và những người đồng hành.",
        en: "A cabin optimised so every trip is comfortable for you and your passengers.",
      },
      images: [
        "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-noi-that-khoang-lai-man-hinh-cam-ung-desktop.webp",
      ],
    },
    // Trang gốc chỉ có một bảng thông số chung cho Eco và Plus
    specColumns: [{ slug: "all", name: "VF 3" }],
    specs: [
      {
        key: "dimensions",
        rows: [
          {
            label: { vi: "Dài x Rộng x Cao (mm)", en: "Length x Width x Height (mm)" },
            values: { all: "3.190 x 1.679 x 1.652" },
          },
          {
            label: { vi: "Đường kính quay đầu tối thiểu", en: "Minimum turning diameter" },
            values: { all: "9 m" },
          },
          { label: { vi: "Mô men xoắn cực đại", en: "Maximum torque" }, values: { all: "110 Nm" } },
          { label: { vi: "Công suất tối đa", en: "Maximum power" }, values: { all: "30 kW" } },
          { label: { vi: "Số chỗ ngồi", en: "Seats" }, values: { all: "4" } },
        ],
      },
      {
        key: "battery",
        rows: [
          {
            label: { vi: "Quãng đường di chuyển (NEDC)*", en: "Range (NEDC)*" },
            values: { all: { vi: "215 km/1 lần sạc", en: "215 km per charge" } },
          },
          {
            label: { vi: "Dung lượng pin khả dụng", en: "Usable battery capacity" },
            values: { all: "18,64 kWh" },
          },
          {
            label: { vi: "Sạc nhanh từ 10% - 70%", en: "Fast charge 10% - 70%" },
            values: { all: { vi: "36 phút", en: "36 minutes" } },
          },
          {
            label: { vi: "Công suất sạc nhanh DC tối đa", en: "Maximum DC fast-charging power" },
            values: { all: "24 kW" },
          },
        ],
      },
      {
        key: "technology",
        rows: [
          {
            label: { vi: "Hỗ trợ khởi hành ngang dốc (HSA)", en: "Hill start assist (HSA)" },
            values: { all: yes },
          },
          {
            label: { vi: "Hệ thống chống bó cứng phanh (ABS)", en: "Anti-lock braking (ABS)" },
            values: { all: yes },
          },
          {
            label: { vi: "Cảm biến sau hỗ trợ đỗ xe", en: "Rear parking sensors" },
            values: { all: yes },
          },
          {
            label: { vi: "Hệ thống túi khí", en: "Airbags" },
            values: { all: { vi: "1 túi khí", en: "1 airbag" } },
          },
          {
            label: { vi: "Màn hình giải trí cảm ứng", en: "Touchscreen infotainment" },
            values: { all: "10 inch" },
          },
        ],
      },
    ],
    faq: [
      {
        q: {
          vi: "VF 3 giá bao nhiêu, lăn bánh hết bao nhiêu?",
          en: "How much does VF 3 cost, on the road?",
        },
        a: {
          vi: "VF 3 có 2 phiên bản: VF 3 Eco 285.000.000 VNĐ và VF 3 Plus 296.000.000 VNĐ. Giá lăn bánh gồm giá xe và các khoản phí khi đăng ký: lệ phí trước bạ, phí cấp biển số, phí đăng kiểm, phí bảo trì đường bộ và bảo hiểm trách nhiệm dân sự bắt buộc; mức phí tuỳ tỉnh/thành nơi đăng ký.",
          en: "VF 3 comes in 2 versions: VF 3 Eco at VND 285,000,000 and VF 3 Plus at VND 296,000,000. The on-road price adds registration costs: registration fee, number plate, inspection, road maintenance fee and compulsory civil liability insurance; the amounts depend on the province of registration.",
        },
      },
      {
        q: {
          vi: "VF 3 đi được bao nhiêu km mỗi lần sạc, sạc nhanh mất bao lâu?",
          en: "How far does VF 3 go per charge, and how long does fast charging take?",
        },
        a: {
          vi: "Mỗi lần sạc đầy, VF 3 đi được 215 km (chuẩn NEDC). Sạc nhanh từ 10% lên 70% mất khoảng 36 phút. Xe sạc được tại trạm sạc công cộng và tại nhà.",
          en: "On a full charge VF 3 travels 215 km (NEDC). Fast charging from 10% to 70% takes about 36 minutes. You can charge at public stations or at home.",
        },
      },
      {
        q: { vi: "Mua VF 3 trả góp như thế nào?", en: "Can I buy VF 3 in instalments?" },
        a: {
          vi: "Bạn có thể mua VF 3 trả góp qua các ngân hàng liên kết với VinFast. Số tiền trả trước, kỳ hạn vay và khoản trả hằng tháng tuỳ phiên bản và ngân hàng. Để được tư vấn phương án cụ thể, vui lòng liên hệ tư vấn viên VinFast.",
          en: "Yes, through VinFast's partner banks. The down payment, loan term and monthly payment depend on the version and the bank. Contact a VinFast consultant for a specific plan.",
        },
      },
      {
        q: { vi: "VF 3 được bảo hành bao lâu?", en: "What is the VF 3 warranty?" },
        a: {
          vi: "VF 3 được bảo hành 7 năm hoặc 160.000 km (tuỳ điều kiện nào đến trước), thực hiện tại toàn bộ xưởng dịch vụ VinFast trên toàn quốc, theo điều kiện chính sách bảo hành của VinFast.",
          en: "VF 3 is covered for 7 years or 160,000 km (whichever comes first) at every VinFast service workshop nationwide, under VinFast's warranty terms.",
        },
      },
      {
        q: {
          vi: "Đặt cọc VF 3 online như thế nào và nhận xe ở đâu?",
          en: "How do I place a VF 3 deposit online, and where do I collect the car?",
        },
        a: {
          vi: "Bấm “Đặt cọc ngay”, chọn phiên bản, màu xe và điểm nhận xe, rồi thanh toán tiền cọc. Sau khi đặt cọc thành công, tư vấn viên VinFast sẽ liên hệ để hướng dẫn thủ tục và hẹn lịch nhận xe.",
          en: "Press “Deposit now”, choose the version, colour and pickup point, then pay the deposit. A VinFast consultant will then contact you about paperwork and a handover date.",
        },
      },
    ],
    closing:
      "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-chay-duong-co-cay-thanh-pho-desktop.webp",
  },

  "vf-9": {
    slug: "vf-9",
    tagline: {
      vi: "Chuẩn di chuyển xanh của người thành đạt",
      en: "The green mobility standard for achievers",
    },
    hero: {
      desktop:
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-hero-banner-desktop-20260915.webp",
    },
    intro: {
      title: { vi: "Bản lĩnh dẫn đầu", en: "Born to lead" },
      subtitle: { vi: "Mạnh mẽ thu hút mọi ánh nhìn", en: "Powerful presence, all eyes on it" },
    },
    colorsTitle: { vi: "Mẫu eSUV cỡ lớn Hạng sang", en: "A full-size luxury eSUV" },
    highlights: {
      eco: { rangeKm: 626, rangeStandard: "WLTP", fastChargeMinutes: 35 },
      plus: { rangeKm: 602, rangeStandard: "WLTP", fastChargeMinutes: 35 },
      "plus-ghe-co-truong": { rangeKm: 602, rangeStandard: "WLTP", fastChargeMinutes: 35 },
    },
    warranty: { vi: "10 năm hoặc 200.000 km", en: "10 years or 200,000 km" },
    brochure:
      "https://static-cms-prod.vinfastauto.com/brochure/11112026/16112026%20Brochure%20VF%209.pdf",
    design: {
      title: { vi: "Thiết kế Cân bằng động", en: "Dynamic balance design" },
      subtitle: {
        vi: "Được lấy cảm hứng từ du thuyền sang trọng",
        en: "Inspired by luxury yachts",
      },
      images: [
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-decoration-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-decoration-expanded-desktop.webp",
      ],
    },
    exterior: {
      gallery: [
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-slider-1-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-slider-3-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-slider-4-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-slider-5-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-slider-6-desktop.webp",
      ],
      features: [
        {
          image:
            "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-highlight-1-desktop-20260915.webp",
          title: {
            vi: "Nóc xe nghiêng dần về phía sau như thiết kế tầng nóc của một chiếc du thuyền hạng sang",
            en: "A roofline that slopes gently rearwards, like the upper deck of a luxury yacht",
          },
        },
        {
          image:
            "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-highlight-3-desktop-20260915.webp",
          title: {
            vi: "Logo hình chữ V nổi bật và dải đèn LED nhận diện thương hiệu bắt mắt trong bất kỳ điều kiện ánh sáng nào",
            en: "A bold V logo and signature LED strip that stand out in any light",
          },
        },
        {
          image:
            "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-exterior-highlight-2-desktop.webp",
          title: {
            vi: "Hốc gió độc đáo trên ca-pô và cản trước tối ưu tính khí động học",
            en: "Distinctive air intakes on the bonnet and front bumper for better aerodynamics",
          },
        },
      ],
    },
    interior: {
      title: {
        vi: "Sự kết hợp hoàn hảo giữa Thẩm mỹ và trải nghiệm tiện nghi",
        en: "Where aesthetics meet comfort",
      },
      subtitle: {
        vi: "Thiết kế hướng đến sự thoải mái và tiện nghi trong từng hành trình",
        en: "Designed for comfort and convenience on every journey",
      },
      images: [
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-thumbnail-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-1-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-2-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-3-desktop.webp",
        "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-5-desktop.webp",
      ],
    },
    specColumns: [
      { slug: "eco", name: "VF 9 Eco" },
      { slug: "plus", name: "VF 9 Plus" },
    ],
    specs: [
      {
        key: "dimensions",
        rows: [
          { label: { vi: "Chiều dài cơ sở", en: "Wheelbase" }, values: { all: "3.149 mm" } },
          {
            label: { vi: "Hệ dẫn động", en: "Drivetrain" },
            values: {
              all: { vi: "AWD/2 cầu toàn thời gian", en: "AWD, full-time all-wheel drive" },
            },
          },
          { label: { vi: "Mô men xoắn cực đại", en: "Maximum torque" }, values: { all: "620 Nm" } },
          {
            label: { vi: "Công suất tối đa", en: "Maximum power" },
            values: { all: "402 hp / 300 kW" },
          },
          { label: { vi: "Số chỗ ngồi", en: "Seats" }, values: { all: "7" } },
        ],
      },
      {
        key: "battery",
        rows: [
          {
            label: { vi: "Quãng đường di chuyển (WLTP)*", en: "Range (WLTP)*" },
            values: {
              eco: { vi: "626 km/lần sạc", en: "626 km per charge" },
              plus: { vi: "602 km/lần sạc", en: "602 km per charge" },
            },
          },
          {
            label: { vi: "Dung lượng pin khả dụng", en: "Usable battery capacity" },
            values: { all: "123 kWh" },
          },
          {
            label: { vi: "Công suất sạc chậm AC tối đa", en: "Maximum AC charging power" },
            values: {
              all: { vi: "6,6 kW 1 pha, 11 kW 3 pha", en: "6.6 kW 1-phase, 11 kW 3-phase" },
            },
          },
        ],
      },
      {
        key: "technology",
        rows: [
          {
            label: { vi: "Điều hoà tự động", en: "Automatic climate control" },
            values: {
              all: {
                vi: "3 vùng, kiểm soát chất lượng không khí và ion hoá không khí",
                en: "3-zone, with air quality control and ionisation",
              },
            },
          },
          {
            label: { vi: "Lọc không khí cabin", en: "Cabin air filter" },
            values: { all: "Combi 1.0" },
          },
          {
            label: { vi: "Hệ thống túi khí", en: "Airbags" },
            values: { all: { vi: "11 túi khí", en: "11 airbags" } },
          },
          {
            label: { vi: "Màn hình giải trí", en: "Infotainment screens" },
            values: {
              eco: { vi: "15,6 inch trung tâm", en: "15.6-inch centre" },
              plus: {
                vi: "15,6 inch phía trước, 8 inch phía sau",
                en: "15.6-inch front, 8-inch rear",
              },
            },
          },
        ],
      },
    ],
    faq: [
      {
        q: {
          vi: "VF 9 giá bao nhiêu, lăn bánh hết bao nhiêu?",
          en: "How much does VF 9 cost, on the road?",
        },
        a: {
          vi: "VF 9 có 3 phiên bản: VF 9 Eco 1.348.000.000 VNĐ; VF 9 Plus tuỳ chọn 7 chỗ 1.529.000.000 VNĐ; VF 9 Plus tuỳ chọn ghế cơ trưởng 1.561.000.000 VNĐ. Giá lăn bánh gồm giá xe và các khoản phí khi đăng ký: lệ phí trước bạ, phí cấp biển số, phí đăng kiểm, phí bảo trì đường bộ và bảo hiểm trách nhiệm dân sự bắt buộc; mức phí tuỳ tỉnh/thành nơi đăng ký.",
          en: "VF 9 comes in 3 versions: VF 9 Eco at VND 1,348,000,000; VF 9 Plus 7-seat at VND 1,529,000,000; VF 9 Plus with captain's chairs at VND 1,561,000,000. The on-road price adds registration costs: registration fee, number plate, inspection, road maintenance fee and compulsory civil liability insurance; the amounts depend on the province of registration.",
        },
      },
      {
        q: {
          vi: "VF 9 đi được bao nhiêu km mỗi lần sạc, sạc nhanh mất bao lâu?",
          en: "How far does VF 9 go per charge, and how long does fast charging take?",
        },
        a: {
          vi: "Mỗi lần sạc đầy, VF 9 đi được 626 km với bản Eco và 602 km với bản Plus (chuẩn WLTP). Sạc nhanh từ 10% lên 70% mất khoảng 35 phút. Xe sạc được tại trạm sạc công cộng và tại nhà.",
          en: "On a full charge VF 9 travels 626 km (Eco) or 602 km (Plus) under WLTP. Fast charging from 10% to 70% takes about 35 minutes. You can charge at public stations or at home.",
        },
      },
      {
        q: { vi: "Mua VF 9 trả góp như thế nào?", en: "Can I buy VF 9 in instalments?" },
        a: {
          vi: "Bạn có thể mua VF 9 trả góp qua các ngân hàng liên kết với VinFast. Số tiền trả trước, kỳ hạn vay và khoản trả hằng tháng tuỳ phiên bản và ngân hàng. Để được tư vấn phương án cụ thể, vui lòng liên hệ tư vấn viên VinFast.",
          en: "Yes, through VinFast's partner banks. The down payment, loan term and monthly payment depend on the version and the bank. Contact a VinFast consultant for a specific plan.",
        },
      },
      {
        q: { vi: "VF 9 được bảo hành bao lâu?", en: "What is the VF 9 warranty?" },
        a: {
          vi: "VF 9 được bảo hành 10 năm hoặc 200.000 km (tuỳ điều kiện nào đến trước), thực hiện tại toàn bộ xưởng dịch vụ VinFast trên toàn quốc, theo điều kiện chính sách bảo hành của VinFast.",
          en: "VF 9 is covered for 10 years or 200,000 km (whichever comes first) at every VinFast service workshop nationwide, under VinFast's warranty terms.",
        },
      },
      {
        q: {
          vi: "Đặt cọc VF 9 online như thế nào và nhận xe ở đâu?",
          en: "How do I place a VF 9 deposit online, and where do I collect the car?",
        },
        a: {
          vi: "Bấm “Đặt cọc ngay”, chọn phiên bản, màu xe và điểm nhận xe, rồi thanh toán tiền cọc. Sau khi đặt cọc thành công, tư vấn viên VinFast sẽ liên hệ để hướng dẫn thủ tục và hẹn lịch nhận xe.",
          en: "Press “Deposit now”, choose the version, colour and pickup point, then pay the deposit. A VinFast consultant will then contact you about paperwork and a handover date.",
        },
      },
    ],
    closing: "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-bottom-banner-desktop.webp",
  },
};

export { rangeNote };
