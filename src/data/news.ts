/**
 * Tin tức (trang /tin-tuc/[category] và /tin-tuc/[category]/[slug]). Bài viết ngắn, nội dung tự soạn cho bản
 * demo; ảnh dùng lại ảnh có sẵn trong public/images/vinfast.
 */
export type NewsLocale = "vi" | "en";
export type L10n = Record<NewsLocale, string>;

export const NEWS_CATEGORIES = ["cong-ty", "o-to-dien", "xe-may-dien"] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export const NEWS_CATEGORY_LABEL: Record<NewsCategory, L10n> = {
  "cong-ty": { vi: "Tin công ty", en: "Company news" },
  "o-to-dien": { vi: "Ô tô điện", en: "Electric cars" },
  "xe-may-dien": { vi: "Xe máy điện", en: "E-scooters" },
};

export type NewsArticle = {
  slug: string;
  category: NewsCategory;
  /** yyyy-mm-dd */
  date: string;
  image: string;
  title: L10n;
  excerpt: L10n;
  body: Record<NewsLocale, string[]>;
};

const IMG = "/images/vinfast";

export const NEWS: NewsArticle[] = [
  // ——— Tin công ty ———
  {
    slug: "vinfast-dat-moc-giao-xe-ky-luc-2026",
    category: "cong-ty",
    date: "2026-12-12",
    image: `${IMG}/nha-may-vinfast.jpg`,
    title: {
      vi: "VinFast đạt mốc giao xe kỷ lục trong năm 2026",
      en: "VinFast reaches record deliveries in 2026",
    },
    excerpt: {
      vi: "Sản lượng bàn giao ô tô và xe máy điện tăng mạnh, khẳng định vị thế thương hiệu xe điện Việt.",
      en: "Car and e-scooter deliveries grew strongly, cementing the Vietnamese EV brand's position.",
    },
    body: {
      vi: [
        "Năm 2026 đánh dấu cột mốc mới của VinFast khi sản lượng bàn giao ô tô và xe máy điện cùng đạt mức cao nhất từ trước đến nay.",
        "Nhu cầu tăng mạnh ở các dòng xe đô thị như VF 3, VF 5 và các mẫu xe máy điện phổ thông đã góp phần lớn vào kết quả này.",
        "Nhà máy tại Hải Phòng tiếp tục nâng công suất, đồng thời tối ưu chuỗi cung ứng để rút ngắn thời gian giao xe cho khách hàng.",
        "VinFast cho biết sẽ tiếp tục mở rộng mạng lưới showroom, xưởng dịch vụ và trạm sạc trong năm tới.",
      ],
      en: [
        "2026 marks a new milestone for VinFast as both car and e-scooter deliveries hit their highest level ever.",
        "Strong demand for city models such as the VF 3, VF 5 and mainstream e-scooters drove much of the result.",
        "The Hai Phong factory continues to scale up while the supply chain is optimised to shorten delivery times.",
        "VinFast plans to keep expanding its showroom, service and charging network next year.",
      ],
    },
  },
  {
    slug: "mo-rong-mang-luoi-tram-sac-toan-quoc",
    category: "cong-ty",
    date: "2026-11-20",
    image: `${IMG}/oto-tram-sac-hero-banner.webp`,
    title: {
      vi: "Mở rộng mạng lưới trạm sạc trên toàn quốc",
      en: "Charging network expands nationwide",
    },
    excerpt: {
      vi: "Hàng nghìn cổng sạc mới được lắp đặt dọc các tuyến quốc lộ và khu đô thị.",
      en: "Thousands of new charging ports installed along highways and in urban areas.",
    },
    body: {
      vi: [
        "Mạng lưới trạm sạc tiếp tục được mở rộng tại 63 tỉnh thành, ưu tiên các tuyến cao tốc và khu dân cư đông đúc.",
        "Các trạm sạc nhanh mới giúp rút ngắn thời gian sạc, thuận tiện cho những chuyến đi xa.",
        "Khách hàng có thể tìm trạm, xem tình trạng cổng sạc và thanh toán trực tiếp trên ứng dụng VinFast.",
      ],
      en: [
        "The charging network keeps growing across 63 provinces, prioritising expressways and dense residential areas.",
        "New fast chargers cut charging time, making long trips more convenient.",
        "Customers can find stations, check port status and pay directly in the VinFast app.",
      ],
    },
  },
  {
    slug: "chuong-trinh-chuyen-doi-xanh",
    category: "cong-ty",
    date: "2026-10-05",
    image: `${IMG}/hinh-anh-banner-chuyen-doi-xanh-desktop-0411.webp`,
    title: {
      vi: "Chương trình “Chuyển đổi xanh” tiếp tục được gia hạn",
      en: "“Green Transition” programme extended",
    },
    excerpt: {
      vi: "Ưu đãi đổi xe xăng lấy xe điện áp dụng thêm cho nhiều mẫu xe mới.",
      en: "Trade-in incentives from petrol to electric now cover more new models.",
    },
    body: {
      vi: [
        "Chương trình hỗ trợ khách hàng chuyển từ xe xăng sang xe điện được gia hạn với nhiều ưu đãi hấp dẫn.",
        "Khách hàng đổi xe cũ được hỗ trợ thêm vào giá mua xe mới, kèm các gói sạc pin ưu đãi.",
        "Thủ tục định giá xe cũ được thực hiện nhanh gọn ngay tại showroom.",
      ],
      en: [
        "The programme helping customers switch from petrol to electric vehicles has been extended with attractive offers.",
        "Customers trading in their old vehicle receive extra support on the new purchase plus discounted charging packages.",
        "Valuation of the old vehicle is done quickly right at the showroom.",
      ],
    },
  },
  {
    slug: "he-sinh-thai-dich-vu-toan-dien",
    category: "cong-ty",
    date: "2026-08-18",
    image: `${IMG}/hinh-anh-he-sinh-thai-toan-dien-desktop-0210.webp`,
    title: {
      vi: "Hệ sinh thái dịch vụ toàn diện cho người dùng xe điện",
      en: "A complete service ecosystem for EV owners",
    },
    excerpt: {
      vi: "Từ sạc, bảo dưỡng đến cứu hộ 24/7 – mọi nhu cầu đều có trên một ứng dụng.",
      en: "From charging and maintenance to 24/7 roadside help – all in one app.",
    },
    body: {
      vi: [
        "VinFast xây dựng hệ sinh thái khép kín gồm sạc pin, bảo dưỡng, sửa chữa và cứu hộ cho người dùng xe điện.",
        "Ứng dụng VinFast cho phép đặt lịch dịch vụ, theo dõi tình trạng xe và nhận thông báo bảo dưỡng định kỳ.",
        "Dịch vụ cứu hộ 24/7 sẵn sàng hỗ trợ khách hàng trên mọi hành trình.",
      ],
      en: [
        "VinFast has built a closed-loop ecosystem covering charging, maintenance, repairs and roadside assistance.",
        "The VinFast app lets owners book services, monitor their vehicle and receive maintenance reminders.",
        "24/7 roadside assistance is ready to help on every journey.",
      ],
    },
  },

  // ——— Ô tô điện ———
  {
    slug: "vf-6-the-he-moi-ra-mat",
    category: "o-to-dien",
    date: "2026-12-08",
    image: `${IMG}/banner-vf6-new-desktop_0.webp`,
    title: {
      vi: "VF 6 thế hệ mới chính thức ra mắt",
      en: "The new-generation VF 6 officially launches",
    },
    excerpt: {
      vi: "Thiết kế tinh chỉnh, nội thất nâng cấp và quãng đường di chuyển ấn tượng hơn.",
      en: "Refined design, upgraded interior and longer driving range.",
    },
    body: {
      vi: [
        "VF 6 thế hệ mới mang diện mạo hiện đại hơn với dải đèn LED mảnh và la-zăng thiết kế mới.",
        "Khoang nội thất được nâng cấp vật liệu, màn hình trung tâm lớn và hệ thống hỗ trợ lái thông minh.",
        "Mẫu xe hướng đến các gia đình trẻ cần một chiếc SUV đô thị rộng rãi, tiết kiệm chi phí vận hành.",
        "Khách hàng có thể đặt cọc trực tuyến và đăng ký lái thử ngay hôm nay.",
      ],
      en: [
        "The new VF 6 gets a more modern look with slim LED light bars and newly designed wheels.",
        "The cabin gains upgraded materials, a large centre screen and smart driver assistance.",
        "It targets young families who want a roomy urban SUV with low running costs.",
        "Customers can place a deposit online and book a test drive today.",
      ],
    },
  },
  {
    slug: "vf-mpv-7-lua-chon-cho-dai-gia-dinh",
    category: "o-to-dien",
    date: "2026-11-14",
    image: `${IMG}/hinh-anh-banner-vf-mpv-7-dai-gia-dinh-desktop-0311.webp`,
    title: {
      vi: "VF MPV 7 – lựa chọn mới cho đại gia đình",
      en: "VF MPV 7 – a new choice for big families",
    },
    excerpt: {
      vi: "Bảy chỗ ngồi rộng rãi, vận hành êm ái và chi phí sử dụng thấp.",
      en: "Seven roomy seats, smooth driving and low running costs.",
    },
    body: {
      vi: [
        "VF MPV 7 được thiết kế cho những gia đình đông thành viên với ba hàng ghế linh hoạt.",
        "Động cơ điện vận hành êm, không tiếng ồn, mang lại trải nghiệm thoải mái trên mọi hành trình.",
        "Chi phí sạc điện thấp hơn đáng kể so với xe xăng cùng phân khúc.",
      ],
      en: [
        "The VF MPV 7 is designed for large families with three flexible seat rows.",
        "Its electric motor is quiet and smooth, making every trip comfortable.",
        "Charging costs are significantly lower than petrol rivals in the same segment.",
      ],
    },
  },
  {
    slug: "vf-5-green-xe-dien-do-thi",
    category: "o-to-dien",
    date: "2026-09-27",
    image: `${IMG}/homepage_vf5_green_1920.webp`,
    title: {
      vi: "VF 5 Green: xe điện đô thị nhỏ gọn, tiết kiệm",
      en: "VF 5 Green: a compact, efficient city EV",
    },
    excerpt: {
      vi: "Phiên bản dành cho dịch vụ vận tải với chi phí vận hành tối ưu.",
      en: "A version built for ride-hailing with optimised running costs.",
    },
    body: {
      vi: [
        "VF 5 Green hướng tới các tài xế dịch vụ cần một chiếc xe bền bỉ, chi phí thấp.",
        "Kích thước nhỏ gọn giúp xe dễ dàng di chuyển trong phố đông và đỗ xe thuận tiện.",
        "Chính sách bảo hành dài hạn và mạng lưới dịch vụ rộng giúp yên tâm khai thác hằng ngày.",
      ],
      en: [
        "The VF 5 Green targets service drivers who need a durable, low-cost car.",
        "Its compact size makes it easy to navigate busy streets and park.",
        "A long warranty and wide service network give peace of mind for daily use.",
      ],
    },
  },
  {
    slug: "kinh-nghiem-sac-o-to-dien-mua-dong",
    category: "o-to-dien",
    date: "2026-07-03",
    image: `${IMG}/hinh-anh-banner-tiet-kiem-tren-tung-km-desktop-0411.webp`,
    title: {
      vi: "5 mẹo sạc ô tô điện hiệu quả",
      en: "5 tips for efficient EV charging",
    },
    excerpt: {
      vi: "Giữ pin bền lâu và tiết kiệm chi phí với vài thói quen đơn giản.",
      en: "Keep your battery healthy and save money with a few simple habits.",
    },
    body: {
      vi: [
        "Duy trì mức pin trong khoảng 20–80% cho việc sử dụng hằng ngày để kéo dài tuổi thọ pin.",
        "Ưu tiên sạc chậm tại nhà vào ban đêm; dùng sạc nhanh khi cần đi xa.",
        "Đặt lịch sạc trên ứng dụng để tận dụng khung giờ giá điện thấp.",
        "Làm mát hoặc sưởi khoang lái trước khi khởi hành khi xe vẫn đang cắm sạc.",
        "Cập nhật phần mềm thường xuyên để tối ưu hiệu suất pin.",
      ],
      en: [
        "Keep the battery between 20–80% for daily use to extend its lifespan.",
        "Prefer slow home charging overnight; use fast charging for long trips.",
        "Schedule charging in the app to use off-peak electricity rates.",
        "Pre-condition the cabin while the car is still plugged in.",
        "Update software regularly to optimise battery performance.",
      ],
    },
  },

  // ——— Xe máy điện ———
  {
    slug: "doi-pin-xe-may-dien-trong-mot-phut",
    category: "xe-may-dien",
    date: "2026-12-02",
    image: `${IMG}/xe-may-tu-doi-pin-hero-banner_0.webp`,
    title: {
      vi: "Đổi pin xe máy điện chỉ trong một phút",
      en: "Swap your e-scooter battery in one minute",
    },
    excerpt: {
      vi: "Tủ đổi pin tự động xuất hiện tại nhiều điểm, không cần chờ sạc.",
      en: "Automatic battery-swap cabinets are rolling out – no waiting to charge.",
    },
    body: {
      vi: [
        "Hệ thống tủ đổi pin tự động giúp người dùng thay pin đầy chỉ trong khoảng một phút.",
        "Các tủ được đặt tại cửa hàng tiện lợi, bãi gửi xe và khu dân cư để thuận tiện tối đa.",
        "Người dùng chỉ cần quét mã trên ứng dụng, lấy pin đầy và tiếp tục hành trình.",
      ],
      en: [
        "Automatic swap cabinets let riders get a full battery in about a minute.",
        "Cabinets are placed at convenience stores, parking lots and residential areas.",
        "Just scan the code in the app, take a full battery and keep riding.",
      ],
    },
  },
  {
    slug: "thue-pin-xe-may-dien-tiet-kiem",
    category: "xe-may-dien",
    date: "2026-10-22",
    image: `${IMG}/xe-may-thue-pin-hero-banner-0610.webp`,
    title: {
      vi: "Thuê pin xe máy điện: giảm chi phí mua xe ban đầu",
      en: "E-scooter battery rental lowers the upfront cost",
    },
    excerpt: {
      vi: "Gói thuê pin linh hoạt giúp sở hữu xe máy điện dễ dàng hơn.",
      en: "Flexible battery rental plans make owning an e-scooter easier.",
    },
    body: {
      vi: [
        "Với chính sách thuê pin, giá mua xe giảm đáng kể vì không bao gồm pin.",
        "Khách hàng trả phí thuê pin hằng tháng, được bảo hành và thay pin khi dung lượng suy giảm.",
        "Dùng công cụ tính chi phí sử dụng để so sánh giữa thuê pin và mua pin.",
      ],
      en: [
        "With battery rental, the vehicle price drops significantly because the battery is not included.",
        "Customers pay a monthly fee and get warranty plus replacement when capacity degrades.",
        "Use the running-cost calculator to compare renting and owning the battery.",
      ],
    },
  },
  {
    slug: "rasad-sadie-hai-phong-cach",
    category: "xe-may-dien",
    date: "2026-09-10",
    image: `${IMG}/hinh-anh-banner-hai-phong-cach-desktop-0212.webp`,
    title: {
      vi: "RASAD và SADIE: hai phong cách, một chất điện",
      en: "RASAD and SADIE: two styles, one electric soul",
    },
    excerpt: {
      vi: "Bộ đôi xe máy điện cao cấp với tốc độ tối đa 100 km/h.",
      en: "A premium e-scooter duo with a top speed of 100 km/h.",
    },
    body: {
      vi: [
        "RASAD mang phong cách thể thao mạnh mẽ, trong khi SADIE hướng tới vẻ thanh lịch.",
        "Cả hai đều sở hữu động cơ 7.500 W, quãng đường khoảng 160 km mỗi lần sạc.",
        "Các tính năng kết nối thông minh giúp định vị xe và khoá xe từ xa qua điện thoại.",
      ],
      en: [
        "RASAD has a bold sporty style while SADIE aims for elegance.",
        "Both use a 7,500 W motor with around 160 km of range per charge.",
        "Smart connectivity lets riders locate and lock the scooter from their phone.",
      ],
    },
  },
  {
    slug: "evo-grand-xe-may-dien-cho-hoc-sinh",
    category: "xe-may-dien",
    date: "2026-08-01",
    image: `${IMG}/hinh-anh-banner-tinh-te-hon-desktop-0212.webp`,
    title: {
      vi: "Chọn xe máy điện cho học sinh: an toàn là trên hết",
      en: "Choosing an e-scooter for students: safety first",
    },
    excerpt: {
      vi: "Các mẫu tốc độ thấp, không cần bằng lái, phù hợp cho học sinh.",
      en: "Low-speed models that need no licence are ideal for students.",
    },
    body: {
      vi: [
        "Học sinh dưới 16 tuổi nên chọn xe có tốc độ tối đa dưới 50 km/h như Evo Lite, Flazz hay Zgoo.",
        "Trọng lượng nhẹ, yên thấp giúp các em dễ điều khiển và dắt xe.",
        "Phụ huynh có thể theo dõi vị trí xe qua ứng dụng để yên tâm hơn.",
      ],
      en: [
        "Students under 16 should choose scooters under 50 km/h such as Evo Lite, Flazz or Zgoo.",
        "Light weight and low seats make them easy to ride and push.",
        "Parents can track the scooter's location in the app for extra peace of mind.",
      ],
    },
  },
];

export const newsByCategory = (category: NewsCategory) =>
  NEWS.filter((a) => a.category === category).sort((a, b) => b.date.localeCompare(a.date));

export const findArticle = (category: string, slug: string) =>
  NEWS.find((a) => a.category === category && a.slug === slug);

export const isNewsCategory = (c: string): c is NewsCategory =>
  (NEWS_CATEGORIES as readonly string[]).includes(c);

export function formatNewsDate(date: string, locale: NewsLocale) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    day: "2-digit",
    month: locale === "vi" ? "2-digit" : "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
