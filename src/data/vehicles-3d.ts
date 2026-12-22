/**
 * Cấu hình trình xem 3D (SPEC F-30, T-12) cho các xe có model.
 * Tên màu, ô màu và ảnh từng màu lấy từ trang đặt cọc vinfastauto.com ngày 2026-12-20
 * (/dat-coc-xe-dien-vf3, /dat-coc-xe-vf9). Mã màu đo từ ảnh ô màu gốc; độ kim loại/độ nhám của sơn
 * là ước lượng để hiển thị, không phải thông số nhà sản xuất.
 * Ảnh nội thất: trang đặt cọc vinfastauto.com ngày 2026-12-20 (VF 3 chỉ có một ảnh khoang lái).
 * Hotspot: vị trí ước lượng từ hình học model, mô tả theo thông tin công khai của VinFast.
 * Model: public/models/*.glb đã chuẩn hoá đơn vị mét, tâm ở gốc, bánh chạm y = 0 (scripts/optimize-models.mjs).
 */

export interface PaintFinish {
  /** Màu thân xe (sRGB) */
  hex: string;
  /** 0 = sơn trơn, 1 = kim loại */
  metalness: number;
  roughness: number;
}

export interface VehicleColor {
  id: string;
  /** Tên thương mại, giữ nguyên ở cả vi và en như site gốc */
  name: string;
  /** CSS background của ô màu (gradient cho màu hai tông) */
  swatch: string;
  paint: PaintFinish;
  /** Màu mui khi là phiên bản hai tông */
  roofHex?: string;
  /** Ảnh xe màu này: placeholder khi tải 3D và ảnh thay thế khi không có WebGL */
  image: string;
}

/**
 * Điểm tính năng gắn trên model (T-13). Toạ độ theo model đã chuẩn hoá (mét, đầu xe hướng +z),
 * đo từ khung bao của từng vật liệu trong file glb. Chữ (tên, mô tả) ở messages: Viewer.hotspots.<id>.
 */
export interface Hotspot {
  id: string;
  position: [number, number, number];
  /** Góc nhìn từ trên xuống khi bay tới (radian, 0 = đỉnh đầu). Mặc định nhìn ngang tầm đèn */
  polar?: number;
  /** Hướng mặt ngoài để ẩn điểm khi quay ra sau xe. Mặc định: từ trục dọc xe ra ngoài */
  normal?: [number, number, number];
}

/** Ảnh nội thất cho chế độ Nội thất (model không có khoang lái). Chữ ở Viewer.interiorShots.<id> */
export interface InteriorShot {
  id: string;
  image: string;
}

export interface Vehicle3D {
  slug: string;
  name: string;
  modelUrl: string;
  /** Tên vật liệu sơn thân xe trong file glb */
  paintMaterial: string;
  /** Độ cao (m) bắt đầu phần mui trên vật liệu sơn, dùng tô màu mui hai tông */
  roofFromY?: number;
  /** Model 3D là CC BY: bắt buộc ghi tên tác giả (CREDITS.md). Không có: model nhóm tự dựng bằng code */
  credit?: { author: string; url: string };
  colors: VehicleColor[];
  hotspots: Hotspot[];
  /** Rỗng: ẩn nút chuyển Ngoại thất / Nội thất */
  interior: InteriorShot[];
}

const WHITE = "#E8E8E6";
const twoTone = (body: string) => `linear-gradient(180deg, ${WHITE} 0 38%, ${body} 38% 100%)`;

/** Model CC BY tải từ Sketchfab (CREDITS.md) */
const downloadedVehicles3D: Record<string, Vehicle3D> = {
  "vf-3": {
    slug: "vf-3",
    name: "VF 3",
    modelUrl: "/models/vf-3.glb",
    paintMaterial: "Blue_Car_Paint.001",
    roofFromY: 1.455,
    credit: {
      author: "Hoàng Huy",
      url: "https://sketchfab.com/3d-models/vinfast-vf3-plus-2026-aa87e1cd1fdd42ae92e5a397e3d5b125",
    },
    hotspots: [
      { id: "led", position: [0.42, 0.82, 1.5] },
      { id: "wheel", position: [0.84, 0.33, 1.03] },
      { id: "taillight", position: [0.42, 0.9, -1.56] },
    ],
    interior: [
      {
        id: "cabin",
        image:
          "/images/vinfast/statics/car/vf3/xe-dien-vinfast-vf3-noi-that-khoang-lai-man-hinh-cam-ung-desktop.webp",
      },
    ],
    colors: [
      {
        id: "infinity-blanc",
        name: "Infinity Blanc",
        swatch: WHITE,
        paint: { hex: WHITE, metalness: 0.05, roughness: 0.3 },
        image: "/images/vinfast/vf3-eco-infinity-blanc.png.webp",
      },
      {
        id: "zenith-grey",
        name: "Zenith Grey",
        swatch: "#989898",
        paint: { hex: "#8C8D8F", metalness: 0.6, roughness: 0.32 },
        image: "/images/vinfast/vf3-eco-zenith-grey.png.webp",
      },
      {
        id: "solar-ruby",
        name: "Solar Ruby",
        swatch: "#C12425",
        paint: { hex: "#B3181B", metalness: 0.35, roughness: 0.3 },
        image: "/images/vinfast/vf3-eco-solar-ruby.png.webp",
      },
      {
        id: "summer-yellow",
        name: "Summer Yellow Body - Infinity Blanc Roof",
        swatch: twoTone("#EDDA61"),
        paint: { hex: "#E8D24F", metalness: 0.1, roughness: 0.3 },
        roofHex: WHITE,
        image: "/images/vinfast/vf3-eco-summer-yellow.png.webp",
      },
      {
        id: "sky-blue",
        name: "Sky Blue - Infinity Blanc Roof",
        swatch: twoTone("#83D9DF"),
        paint: { hex: "#6FCFD6", metalness: 0.1, roughness: 0.3 },
        roofHex: WHITE,
        image: "/images/vinfast/vf3-eco-sky-blue.png.webp",
      },
      {
        id: "rose-pink",
        name: "Rose Pink - Infinity Blanc Roof",
        swatch: twoTone("#FAD6E0"),
        paint: { hex: "#F4C6D3", metalness: 0.1, roughness: 0.3 },
        roofHex: WHITE,
        image: "/images/vinfast/vf3-eco-rose-pink.png.webp",
      },
      {
        id: "urban-mint",
        name: "Urban Mint",
        swatch: "#8E9B8A",
        paint: { hex: "#87957F", metalness: 0.25, roughness: 0.34 },
        image: "/images/vinfast/vf3-eco-urban-mint.png.webp",
      },
    ],
  },
  "vf-9": {
    slug: "vf-9",
    name: "VF 9",
    modelUrl: "/models/vf-9.glb",
    paintMaterial: "Car_Paint.002",
    credit: {
      author: "Giang Trần",
      url: "https://sketchfab.com/3d-models/vinfast-vf9-model-no-interior-cac6cb95b9084d0abee37dccb46fa10b",
    },
    hotspots: [
      { id: "vLight", position: [0, 1.06, 2.47] },
      { id: "wheel", position: [1.14, 0.44, 1.68] },
      { id: "sunroof", position: [0, 1.79, -0.3], polar: 0.62, normal: [0, 1, 0] },
    ],
    interior: [
      {
        id: "cockpit",
        image:
          "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-thumbnail-desktop.webp",
      },
      {
        id: "seats",
        image: "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-5-desktop.webp",
      },
      {
        id: "secondRow",
        image: "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-1-desktop.webp",
      },
      {
        id: "rearScreen",
        image: "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-2-desktop.webp",
      },
      {
        id: "steering",
        image: "/images/vinfast/statics/car/vf9/hinh-anh-vinfast-vf9-interior-bento-3-desktop.webp",
      },
    ],
    colors: [
      {
        id: "infinity-blanc",
        name: "Infinity Blanc",
        swatch: WHITE,
        paint: { hex: WHITE, metalness: 0.05, roughness: 0.28 },
        image: "/images/vinfast/vf9-eco-infinity-blanc.png.webp",
      },
      {
        id: "zenith-grey",
        name: "Zenith Grey",
        swatch: "#979797",
        paint: { hex: "#8C8D8F", metalness: 0.6, roughness: 0.3 },
        image: "/images/vinfast/vf9-eco-zenith-grey.png.webp",
      },
      {
        id: "jet-black",
        name: "Jet Black",
        swatch: "#212121",
        paint: { hex: "#141414", metalness: 0.45, roughness: 0.22 },
        image: "/images/vinfast/vf9-eco-jet-black.png.webp",
      },
      {
        id: "urban-mint",
        name: "Urban Mint",
        swatch: "#8E9B8A",
        paint: { hex: "#87957F", metalness: 0.25, roughness: 0.32 },
        image: "/images/vinfast/vf9-eco-urban-mint.png.webp",
      },
      {
        id: "crimson-red",
        name: "Crimson Red",
        swatch: "#C12525",
        paint: { hex: "#A81419", metalness: 0.4, roughness: 0.28 },
        image: "/images/vinfast/vf9-eco-solar-ruby.png.webp",
      },
      {
        id: "ivy-green",
        name: "Ivy Green",
        swatch: "#42774D",
        paint: { hex: "#2F5E3A", metalness: 0.5, roughness: 0.3 },
        image: "/images/vinfast/vf9-eco-ivy-green.png.webp",
      },
      {
        id: "desat-silver",
        name: "Desat Silver",
        swatch: "#B4B6B8",
        paint: { hex: "#B0B3B6", metalness: 0.85, roughness: 0.28 },
        image: "/images/vinfast/vf9-eco-desat-silver.png.webp",
      },
    ],
  },
};

/**
 * Màu chung của danh mục (data/catalog/vehicles.json) cho các xe dùng model nhóm tự dựng.
 * Ô màu và mã sơn dùng lại số đo từ ô màu gốc của VF 9 cùng tên; VinFast Blue đo từ ảnh xe.
 */
const CATALOG_PAINTS: Record<string, Omit<VehicleColor, "image">> = {
  "infinity-blanc": {
    id: "infinity-blanc",
    name: "Infinity Blanc",
    swatch: WHITE,
    paint: { hex: WHITE, metalness: 0.05, roughness: 0.28 },
  },
  "jet-black": {
    id: "jet-black",
    name: "Jet Black",
    swatch: "#212121",
    paint: { hex: "#141414", metalness: 0.45, roughness: 0.22 },
  },
  "desat-silver": {
    id: "desat-silver",
    name: "Desat Silver",
    swatch: "#B4B6B8",
    paint: { hex: "#B0B3B6", metalness: 0.85, roughness: 0.28 },
  },
  "crimson-red": {
    id: "crimson-red",
    name: "Crimson Red",
    swatch: "#C12525",
    paint: { hex: "#A81419", metalness: 0.4, roughness: 0.28 },
  },
  "ivy-green": {
    id: "ivy-green",
    name: "Ivy Green",
    swatch: "#42774D",
    paint: { hex: "#2F5E3A", metalness: 0.5, roughness: 0.3 },
  },
  "vinfast-blue": {
    id: "vinfast-blue",
    name: "VinFast Blue",
    swatch: "#2A4E9E",
    paint: { hex: "#1E3F8A", metalness: 0.55, roughness: 0.26 },
  },
};

interface SelfBuiltSpec {
  slug: string;
  name: string;
  roofFromY?: number;
  hotspots: Hotspot[];
  /** Ảnh xe theo màu (ảnh render từng màu trên CDN vinfastauto.com); màu thiếu dùng ảnh danh mục */
  images: Partial<Record<keyof typeof CATALOG_PAINTS, string>>;
  fallbackImage: string;
}

/** Model nhóm tự dựng bằng code (scripts/build-car-models.mjs): vật liệu sơn tên Car_Paint, không có khoang lái */
function selfBuilt(spec: SelfBuiltSpec): Vehicle3D {
  return {
    slug: spec.slug,
    name: spec.name,
    modelUrl: `/models/${spec.slug}.glb`,
    paintMaterial: "Car_Paint",
    roofFromY: spec.roofFromY,
    hotspots: spec.hotspots,
    interior: [],
    colors: Object.values(CATALOG_PAINTS).map((c) => ({
      ...c,
      image: spec.images[c.id] ?? spec.fallbackImage,
    })),
  };
}

/** Trang xe dùng chung model với xe gốc (đời mới, bản Green dịch vụ). Ảnh dự phòng theo trang đó */
function alias(base: Vehicle3D, fallbackImage: string, baseFallback: string): Vehicle3D {
  return {
    ...base,
    colors: base.colors.map((c) => (c.image === baseFallback ? { ...c, image: fallbackImage } : c)),
  };
}

const ROOF = { polar: 0.62, normal: [0, 1, 0] as [number, number, number] };

const vf8 = selfBuilt({
  slug: "vf-8",
  name: "VF 8",
  roofFromY: 1.5,
  hotspots: [
    { id: "vLight", position: [0, 0.9, 2.26] },
    { id: "wheel", position: [0.94, 0.36, 1.51] },
    { id: "sunroof", position: [0, 1.67, -0.45], ...ROOF },
  ],
  images: {
    "infinity-blanc": "/images/vinfast/vf8-eco-infinity-blanc.png.webp",
    "jet-black": "/images/vinfast/vf8-eco-jet-black.png.webp",
    "crimson-red": "/images/vinfast/vf8-eco-crimson-red.png.webp",
    "ivy-green": "/images/vinfast/vf8-eco-ivy-green.png.webp",
  },
  fallbackImage: "/images/vinfast/vinfast-vf8-mau-xanh-home.webp",
});

const vf7 = selfBuilt({
  slug: "vf-7",
  name: "VF 7",
  roofFromY: 1.45,
  hotspots: [
    { id: "vLight", position: [0, 0.86, 2.22] },
    { id: "wheel", position: [0.92, 0.37, 1.47] },
    { id: "sunroof", position: [0, 1.64, -0.5], ...ROOF },
  ],
  images: {},
  fallbackImage: "/images/vinfast/vinfast-vf7-mau-den-home.webp",
});

// VF 6: ảnh đỏ dùng bản Solar Ruby, bạc dùng Zenith Grey (màu gần nhất có ảnh), như VF 9
const vf6 = selfBuilt({
  slug: "vf-6",
  name: "VF 6",
  roofFromY: 1.44,
  hotspots: [
    { id: "vLight", position: [0, 0.87, 1.95] },
    { id: "wheel", position: [0.88, 0.36, 1.33] },
    { id: "taillight", position: [0.7, 1.1, -1.96] },
  ],
  images: {
    "infinity-blanc": "/images/vinfast/vf6-eco-infinity-blanc.png.webp",
    "jet-black": "/images/vinfast/vf6-eco-jet-black.png.webp",
    "crimson-red": "/images/vinfast/vf6-eco-solar-ruby.png.webp",
    "desat-silver": "/images/vinfast/vf6-eco-zenith-grey.png.webp",
  },
  fallbackImage: "/images/vinfast/vinfast-vf6-eco-mau-do-home.webp",
});

const vf5 = selfBuilt({
  slug: "vf-5",
  name: "VF 5",
  roofFromY: 1.39,
  hotspots: [
    { id: "vLight", position: [0, 0.79, 1.89] },
    { id: "wheel", position: [0.84, 0.33, 1.19] },
    { id: "taillight", position: [0.72, 1.03, -1.79] },
  ],
  images: {},
  fallbackImage: "/images/vinfast/vinfast-vf5-mau-bac-home.webp",
});

const vfMpv7 = selfBuilt({
  slug: "vf-mpv-7",
  name: "VF MPV 7",
  roofFromY: 1.53,
  hotspots: [
    { id: "vLight", position: [0, 0.92, 2.32] },
    { id: "wheel", position: [0.92, 0.37, 1.49] },
    // Khoang ba hàng ghế: kính hông hàng ghế thứ ba
    { id: "sunroof", position: [0.9, 1.32, -1.25], normal: [1, 0, 0] },
  ],
  images: {},
  fallbackImage: "/images/vinfast/vinfast-vf-mpv7-mau-nau-home.webp",
});

const vf2 = selfBuilt({
  slug: "vf-2",
  name: "VF 2",
  roofFromY: 1.48,
  hotspots: [
    { id: "vLight", position: [0, 0.8, 1.47] },
    { id: "wheel", position: [0.72, 0.27, 1.1] },
    { id: "taillight", position: [0.64, 1.0, -1.42] },
  ],
  images: {},
  fallbackImage: "/images/vinfast/vinfast-vf2-mau-vang-home_0.webp",
});

const ecVan = selfBuilt({
  slug: "ec-van",
  name: "EC Van",
  roofFromY: 1.68,
  hotspots: [
    { id: "vLight", position: [0, 0.95, 1.89] },
    { id: "wheel", position: [0.83, 0.3, 1.38] },
    // Khoang chở hàng: cửa sau
    { id: "sunroof", position: [0, 1.4, -1.97], normal: [0, 0, -1] },
  ],
  images: {},
  fallbackImage: "/images/vinfast/vinfast-ec-van-mau-trang-home.webp",
});

const vfWild = selfBuilt({
  slug: "vf-wild",
  name: "VF WILD",
  roofFromY: 1.69,
  hotspots: [
    { id: "vLight", position: [0, 1.07, 2.6] },
    { id: "wheel", position: [0.99, 0.4, 1.77] },
    // Thùng hàng: giữa sàn thùng, nhìn chéo từ trên xuống
    { id: "sunroof", position: [0, 1.0, -1.5], polar: 0.7, normal: [0, 1, 0] },
  ],
  images: {},
  fallbackImage: "/images/vinfast/vinfast-vf-wild-mau-xam-home.webp",
});

/** Model nhóm tự dựng, khoá theo slug trang xe (gồm trang đời mới và bản Green dùng chung model) */
const selfBuiltVehicles3D: Record<string, Vehicle3D> = {
  "vf-8": vf8,
  "vf-8-the-he-moi": alias(
    vf8,
    "/images/vinfast/vinfast-vf8-all-new-mau-do-home.webp",
    "/images/vinfast/vinfast-vf8-mau-xanh-home.webp",
  ),
  "vf-7": vf7,
  "vf-6": vf6,
  "vf-6-moi": alias(
    vf6,
    "/images/vinfast/vinfast-vf6-moi-home.webp",
    "/images/vinfast/vinfast-vf6-eco-mau-do-home.webp",
  ),
  "nerio-green": alias(
    vf6,
    "/images/vinfast/vinfast-nerio-green-mau-xam-ngang-home.webp",
    "/images/vinfast/vinfast-vf6-eco-mau-do-home.webp",
  ),
  "vf-5": vf5,
  "vf-5-moi": alias(
    vf5,
    "/images/vinfast/vinfast-vf5-premium-home-1311.webp",
    "/images/vinfast/vinfast-vf5-mau-bac-home.webp",
  ),
  "vf-5-green": alias(
    vf5,
    "/images/vinfast/homepage_vf5_green_1920.webp",
    "/images/vinfast/vinfast-vf5-mau-bac-home.webp",
  ),
  "herio-green": alias(
    vf5,
    "/images/vinfast/vinfast-herio-green-mau-xam-ngang-home.webp",
    "/images/vinfast/vinfast-vf5-mau-bac-home.webp",
  ),
  "vf-mpv-7": vfMpv7,
  "vf-limo-green": alias(
    vfMpv7,
    "/images/vinfast/vinfast-vf-limo-green-home-04122026.webp",
    "/images/vinfast/vinfast-vf-mpv7-mau-nau-home.webp",
  ),
  "vf-2": vf2,
  "minio-green": alias(
    vf2,
    "/images/vinfast/vinfast-minio-green-mau-hong-ngang-home.webp",
    "/images/vinfast/vinfast-vf2-mau-vang-home_0.webp",
  ),
  "ec-van": ecVan,
  "vf-wild": vfWild,
};

/** Màu xe máy theo danh mục (data/catalog/vehicles.json); mỗi xe mới có một ảnh nên mọi màu dùng chung ảnh */
const SCOOTER_PAINTS: Omit<VehicleColor, "image">[] = [
  {
    id: "trang",
    name: "Trắng",
    swatch: "#F4F4F2",
    paint: { hex: WHITE, metalness: 0.05, roughness: 0.28 },
  },
  {
    id: "den",
    name: "Đen",
    swatch: "#17181B",
    paint: { hex: "#141414", metalness: 0.45, roughness: 0.22 },
  },
  {
    id: "do",
    name: "Đỏ",
    swatch: "#B3202A",
    paint: { hex: "#A81419", metalness: 0.4, roughness: 0.28 },
  },
  {
    id: "xanh",
    name: "Xanh",
    swatch: "#2C5D8F",
    paint: { hex: "#2C5D8F", metalness: 0.5, roughness: 0.28 },
  },
];

/** Xe máy nhóm tự dựng (scripts/build-scooter-models.mjs); vị trí hotspot do script in ra */
function scooter(slug: string, name: string, image: string, hotspots: Hotspot[]): Vehicle3D {
  return {
    slug,
    name,
    modelUrl: `/models/scooter-${slug}.glb`,
    paintMaterial: "Car_Paint",
    hotspots,
    interior: [],
    colors: SCOOTER_PAINTS.map((c) => ({ ...c, image })),
  };
}

const SEAT = { polar: 0.8, normal: [0, 1, 0] as [number, number, number] };

const scooterVehicles3D: Record<string, Vehicle3D> = {
  rasad: scooter("rasad", "RASAD", "/images/vinfast/hinh-anh-vinfast-rasad-mau-nau-tia-home.webp", [
    { id: "headlight", position: [0.09, 0.74, 0.6] },
    { id: "seat", position: [0, 0.73, -0.25], ...SEAT },
    { id: "wheel", position: [0.07, 0.26, 0.71] },
    { id: "taillight", position: [0.06, 0.74, -0.81] },
  ]),
  "vero-x": scooter("vero-x", "VERO X", "/images/vinfast/vinfast-verox-home.webp", [
    { id: "headlight", position: [0.04, 1.03, 0.5] },
    { id: "seat", position: [0, 0.77, -0.3], ...SEAT },
    { id: "wheel", position: [0.06, 0.24, 0.69] },
    { id: "taillight", position: [0.05, 0.67, -0.73] },
  ]),
};

export const vehicles3D: Record<string, Vehicle3D> = {
  ...downloadedVehicles3D,
  ...selfBuiltVehicles3D,
  ...scooterVehicles3D,
};
