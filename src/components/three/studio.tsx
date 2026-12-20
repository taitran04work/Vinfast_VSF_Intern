"use client";

/**
 * Phần dùng chung của các cảnh 3D (trình xem chi tiết xe, sân khấu trang chủ): đường dẫn bộ giải nén
 * Draco, sửa vật liệu "kim loại đen" và môi trường ánh sáng studio dựng bằng Lightformer.
 */
import { Environment, Lightformer } from "@react-three/drei";
import { MeshStandardMaterial, type Material } from "three";

export const DRACO_PATH = "/draco/";

/**
 * Model Sketchfab hay xuất ốp nhựa/cản đen thành "kim loại đen" (metalness ~1). Kim loại chỉ phản chiếu
 * môi trường nên thành mảng đen kịt, mất khối. Vật liệu tối, đục, kim loại cao -> nhựa nhám.
 * Kính (trong suốt) giữ nguyên để còn phản chiếu.
 */
const fixed = new WeakMap<Material, Material>();
export function fixBlackMetal(material: Material): Material {
  if (!(material instanceof MeshStandardMaterial) || material.transparent) return material;
  const { r, g, b } = material.color;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luminance > 0.04 || material.metalness < 0.5) return material;
  let copy = fixed.get(material);
  if (!copy) {
    const plastic = material.clone();
    plastic.metalness = 0;
    plastic.roughness = Math.max(plastic.roughness, 0.55);
    plastic.color.setRGB(0.012, 0.013, 0.015);
    fixed.set(material, plastic);
    copy = plastic;
  }
  return copy;
}

/**
 * Studio sáng: soft box lớn trên nóc, hai dải đèn hai bên, đèn viền phía sau. Nền xám sáng để sơn trắng
 * vẫn trắng ở vùng không có soft box (nền tối làm sơn trắng ngả xám, ốp nhựa đen mất khối).
 */
export function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#9ba1a9"]} />
      <Lightformer
        form="rect"
        intensity={3}
        position={[0, 6, 0]}
        rotation-x={Math.PI / 2}
        scale={[10, 5, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.6}
        position={[-6, 1.6, 0]}
        rotation-y={Math.PI / 2}
        scale={[14, 1.1, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.6}
        position={[6, 1.6, 0]}
        rotation-y={-Math.PI / 2}
        scale={[14, 1.1, 1]}
      />
      <Lightformer form="rect" intensity={0.9} position={[0, 2, 8]} scale={[8, 2.5, 1]} />
      <Lightformer
        form="rect"
        intensity={1.2}
        position={[0, 2.5, -8]}
        rotation-y={Math.PI}
        scale={[8, 1.5, 1]}
      />
    </Environment>
  );
}
