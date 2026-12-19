/**
 * Dữ liệu footer (SPEC F-02), lấy theo footer của vinfastauto.com/vn_vi.
 * `key` là khoá trong messages Footer.links; href nội bộ theo bảng route SPEC §2.
 */

export type FooterLink = { key: string; href: string };
export type FooterGroup = { key: string; href?: string; items?: FooterLink[] };

export const footerGroups: FooterGroup[] = [
  { key: "aboutVinfast", href: "/gioi-thieu" },
  { key: "aboutVingroup", href: "https://vingroup.net" },
  {
    key: "news",
    items: [
      { key: "newsCompany", href: "/tin-tuc/cong-ty" },
      { key: "newsCars", href: "/tin-tuc/o-to-dien" },
      { key: "newsScooters", href: "/tin-tuc/xe-may-dien" },
    ],
  },
  { key: "showrooms", href: "/showroom-tram-sac" },
  {
    key: "policies",
    items: [
      { key: "privacy", href: "/dieu-khoan#bao-ve-du-lieu" },
      { key: "shipping", href: "/dieu-khoan#van-chuyen" },
      { key: "returns", href: "/dieu-khoan#doi-tra" },
      { key: "disclaimer", href: "/dieu-khoan#mien-tru" },
      { key: "depositTerms", href: "/dieu-khoan#dat-coc" },
      { key: "contracts", href: "/dieu-khoan#dieu-khoan-dieu-kien" },
      { key: "complaints", href: "/dieu-khoan#khieu-nai" },
    ],
  },
  { key: "careers", href: "https://vinfast.com/careers" },
];

/** Kênh liên hệ công khai trên site gốc */
export const contact = {
  hotline: { label: "1900 23 23 89", href: "tel:1900232389" },
  email: "support.vn@vinfastauto.com",
  speakUpUrl: "https://vinfast.ethicspoint.com/",
  speakUpEmail: "v.speakup@vinfast.vn",
} as const;

export const socials = [
  { key: "facebook", label: "Facebook", href: "https://www.facebook.com/VinFastAuto.Official" },
  {
    key: "youtube",
    label: "YouTube",
    href: "https://www.youtube.com/channel/UCA5OijDHvvWJ3vy5iVdWcAQ",
  },
] as const;

export const ecosystem = [
  { label: "Vinhomes", href: "https://vinhomes.vn/vi" },
  { label: "Vinmec", href: "https://vinmec.com/vi/" },
  { label: "Vinpearl", href: "https://vinpearl.com/" },
] as const;

/** Ảnh nền dải đăng ký nhận tin. TODO(T-11): tải về public/images và đổi sang đường dẫn nội bộ. */
export const newsletterBackground =
  "https://static-cms-prod.vinfastauto.com/statics/img/homepage-v2/join-the-charge.webp";
