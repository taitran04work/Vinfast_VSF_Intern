/**
 * Cấu hình trình xem 3D (SPEC F-30, T-12) cho các xe có model.
 * Tên màu, ô màu và ảnh từng màu lấy từ trang đặt cọc vinfastauto.com ngày 2026-12-20
 * (/dat-coc-xe-dien-vf3, /dat-coc-xe-vf9). Mã màu đo từ ảnh ô màu gốc; độ kim loại/độ nhám của sơn
 * là ước lượng để hiển thị, không phải thông số nhà sản xuất.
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

export interface Vehicle3D {
  slug: string;
  name: string;
  modelUrl: string;
  /** Tên vật liệu sơn thân xe trong file glb */
  paintMaterial: string;
  /** Độ cao (m) bắt đầu phần mui trên vật liệu sơn, dùng tô màu mui hai tông */
  roofFromY?: number;
  /** Model 3D là CC BY: bắt buộc ghi tên tác giả (CREDITS.md) */
  credit: { author: string; url: string };
  colors: VehicleColor[];
}

const WHITE = "#E8E8E6";
const twoTone = (body: string) => `linear-gradient(180deg, ${WHITE} 0 38%, ${body} 38% 100%)`;

export const vehicles3D: Record<string, Vehicle3D> = {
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
