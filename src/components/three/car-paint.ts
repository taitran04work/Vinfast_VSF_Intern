import { Color, MathUtils, MeshPhysicalMaterial, type Material } from "three";
import type { PaintFinish } from "@/data/vehicles-3d";

/**
 * Sơn ô tô: lớp màu + lớp clearcoat bóng phía trên (phản chiếu soft box rõ nét như xe thật).
 * Mui hai tông: phần bề mặt sơn cao hơn `roofFromY` (toạ độ thế giới, model đã chuẩn hoá mét)
 * được tô `roofColor`. Model gốc dùng chung một vật liệu cho thân và mui nên tách bằng shader.
 */
export interface CarPaint {
  material: MeshPhysicalMaterial;
  /** Đặt màu đích; `instant` bỏ qua hiệu ứng chuyển màu (lần đầu, reduced motion) */
  setTarget(finish: PaintFinish, roofHex: string | undefined, instant?: boolean): void;
  /** Tiến hiệu ứng chuyển màu một khung hình; trả về true khi còn đang chuyển */
  step(delta: number): boolean;
  dispose(): void;
}

const LAMBDA = 7; // tốc độ tiến tới màu đích (damp), ~0,5 giây để gần như xong
const EPSILON = 1e-3;

export function createCarPaint(source: Material | undefined, roofFromY?: number): CarPaint {
  const material = new MeshPhysicalMaterial({
    name: source?.name ?? "car-paint",
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  // Giữ normal map của vật liệu gốc nếu có (chi tiết khe cửa, gân thân xe)
  if (source && "normalMap" in source && source.normalMap) {
    material.normalMap = source.normalMap as MeshPhysicalMaterial["normalMap"];
  }

  const roof = {
    uRoofColor: { value: new Color() },
    uRoofMix: { value: 0 },
    uRoofY: { value: roofFromY ?? 1e6 },
  };
  if (roofFromY !== undefined) {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, roof);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vPaintY;")
        .replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\nvPaintY = (modelMatrix * vec4(transformed, 1.0)).y;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vPaintY;\nuniform vec3 uRoofColor;\nuniform float uRoofMix;\nuniform float uRoofY;",
        )
        .replace(
          "#include <color_fragment>",
          // Dải chuyển 6 mm để đường ranh mui không răng cưa
          "#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uRoofColor, uRoofMix * smoothstep(uRoofY - 0.003, uRoofY + 0.003, vPaintY));",
        );
    };
    material.customProgramCacheKey = () => "car-paint-roof";
  }

  const target = { color: new Color(), roof: new Color(), roofMix: 0, metalness: 0, roughness: 0 };

  return {
    material,
    setTarget(finish, roofHex, instant = false) {
      target.color.set(finish.hex);
      target.metalness = finish.metalness;
      target.roughness = finish.roughness;
      target.roofMix = roofHex ? 1 : 0;
      // Không có mui riêng: giữ màu mui = màu thân để lúc chuyển không loé màu cũ
      target.roof.set(roofHex ?? finish.hex);
      if (instant) {
        material.color.copy(target.color);
        material.metalness = target.metalness;
        material.roughness = target.roughness;
        roof.uRoofColor.value.copy(target.roof);
        roof.uRoofMix.value = target.roofMix;
      }
    },
    step(delta) {
      const t = 1 - Math.exp(-LAMBDA * delta);
      material.color.lerp(target.color, t);
      roof.uRoofColor.value.lerp(target.roof, t);
      material.metalness = MathUtils.lerp(material.metalness, target.metalness, t);
      material.roughness = MathUtils.lerp(material.roughness, target.roughness, t);
      roof.uRoofMix.value = MathUtils.lerp(roof.uRoofMix.value, target.roofMix, t);

      const diff =
        distance(material.color, target.color) +
        distance(roof.uRoofColor.value, target.roof) +
        Math.abs(material.metalness - target.metalness) +
        Math.abs(material.roughness - target.roughness) +
        Math.abs(roof.uRoofMix.value - target.roofMix);
      return diff > EPSILON;
    },
    dispose() {
      material.dispose();
    },
  };
}

function distance(a: Color, b: Color) {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
}
