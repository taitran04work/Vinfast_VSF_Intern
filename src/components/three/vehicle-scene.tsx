"use client";

/**
 * Cảnh 3D của VehicleViewer. Module này kéo theo three + drei (~250 KB gzip) nên chỉ được nạp
 * bằng next/dynamic khi viewer vào màn hình (xem vehicle-viewer.tsx).
 *
 * Ánh sáng: môi trường studio dựng bằng Lightformer (soft box hình chữ nhật) thay cho file HDRI:
 * không tải thêm file, và các vệt phản chiếu dài trên lớp clearcoat mô tả đường cong thân xe.
 * Môi trường chỉ lo phản chiếu/chiếu sáng; bóng đổ dưới xe do ContactShadows đảm nhận (một lần).
 * Vòng render "demand": chỉ vẽ khi camera chuyển động, đang tự xoay hoặc đang chuyển màu.
 * Hotspot (T-13): nút là DOM thường ở lớp giao diện, cảnh chỉ chiếu điểm 3D ra toạ độ màn hình mỗi khung
 * hình (không dùng drei Html: mỗi nút một React root riêng). Chọn một điểm thì camera bay tới nhìn cận,
 * bỏ chọn hoặc "Đặt lại góc nhìn" thì về góc mặc định.
 */
import { Suspense, useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  CameraControls,
  CameraControlsImpl,
  ContactShadows,
  Environment,
  Lightformer,
  useGLTF,
  useProgress,
} from "@react-three/drei";
import {
  Box3,
  type Camera,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import type { Hotspot, Vehicle3D, VehicleColor } from "@/data/vehicles-3d";
import { createCarPaint, type CarPaint } from "./car-paint";

export interface ViewerApi {
  reset(): void;
  /** dir > 0: lại gần, dir < 0: ra xa */
  zoom(dir: number): void;
  /** Xoay ngang (radian) */
  rotate(angle: number): void;
}

export interface VehicleSceneProps {
  vehicle: Vehicle3D;
  color: VehicleColor;
  /** Người dùng cho phép tự xoay (nút bật/tắt) */
  autoRotate: boolean;
  /** Viewer đang trong màn hình và tab đang mở */
  active: boolean;
  reducedMotion: boolean;
  apiRef: RefObject<ViewerApi | null>;
  /** Hotspot đang chọn (camera bay tới), null: góc nhìn tự do */
  activeHotspot: string | null;
  /** Nút hotspot ở lớp giao diện, theo id; cảnh đặt vị trí (transform) và ẩn khi điểm quay ra sau xe */
  hotspotEls: RefObject<Map<string, HTMLElement>>;
  /** Nút hotspot đang hiện: đổi thì vẽ lại một khung để đặt vị trí ngay */
  showHotspots: boolean;
  onSelectHotspot(id: string | null): void;
  onProgress(progress: number): void;
  onReady(): void;
}

const DRACO_PATH = "/draco/";
const FOV = 30;
/** Góc nhìn mặc định: 3/4 đầu xe (đầu xe hướng +z), mắt hơi cao hơn nóc */
const DEFAULT_AZIMUTH = 0.62;
const DEFAULT_POLAR = 1.2;
const AUTO_ROTATE_SPEED = 0.22; // rad/giây, ~29 giây một vòng
const IDLE_BEFORE_ROTATE = 3500; // ms sau lần thao tác cuối
/** Khoảng cách nhìn cận hotspot, theo tỉ lệ khoảng cách nhìn cả xe */
const FOCUS_DISTANCE = 0.5;
/** Góc nhìn mặc định khi bay tới hotspot: hơi cao hơn tâm điểm */
const FOCUS_POLAR = 1.25;

export default function VehicleScene(props: VehicleSceneProps) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ fov: FOV, near: 0.1, far: 80, position: [6, 2, 7] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        // Tone mapping trung tính: màu sơn hiển thị sát ô màu hơn ACES (ACES ngả vàng, gắt vùng sáng)
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1;
      }}
    >
      <ProgressReporter onProgress={props.onProgress} />
      <Suspense fallback={null}>
        <Stage {...props} />
      </Suspense>
    </Canvas>
  );
}

/**
 * Model Sketchfab hay xuất ốp nhựa/cản đen thành "kim loại đen" (metalness ~1). Kim loại chỉ phản chiếu
 * môi trường nên thành mảng đen kịt, mất khối. Vật liệu tối, đục, kim loại cao -> nhựa nhám.
 * Kính (trong suốt) giữ nguyên để còn phản chiếu.
 */
const fixed = new WeakMap<Material, Material>();
function fixBlackMetal(material: Material): Material {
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

function ProgressReporter({ onProgress }: { onProgress(p: number): void }) {
  const progress = useProgress((s) => s.progress);
  useEffect(() => onProgress(progress), [progress, onProgress]);
  return null;
}

function Stage({
  vehicle,
  color,
  autoRotate,
  active,
  reducedMotion,
  apiRef,
  activeHotspot,
  hotspotEls,
  showHotspots,
  onSelectHotspot,
  onReady,
}: VehicleSceneProps) {
  const { scene } = useGLTF(vehicle.modelUrl, DRACO_PATH);
  const controls = useRef<CameraControlsImpl>(null);
  const invalidate = useThree((s) => s.invalidate);
  const getState = useThree((s) => s.get);
  const size = useThree((s) => s.size);

  // Bản sao riêng cho viewer này; vật liệu sơn thay bằng CarPaint (vật liệu gốc giữ nguyên trong cache)
  const { model, paint, box } = useMemo(() => {
    const model = scene.clone(true);
    let paint: CarPaint | undefined;
    model.traverse((o: Object3D) => {
      if (!(o instanceof Mesh)) return;
      const source = Array.isArray(o.material) ? o.material[0] : o.material;
      if (source?.name === vehicle.paintMaterial) {
        paint ??= createCarPaint(source, vehicle.roofFromY);
        o.material = paint.material;
      } else if (source) {
        o.material = fixBlackMetal(source);
      }
    });
    return { model, paint, box: new Box3().setFromObject(model) };
  }, [scene, vehicle.paintMaterial, vehicle.roofFromY]);
  useEffect(() => () => paint?.dispose(), [paint]);

  const length = box.max.z - box.min.z;
  const target = useMemo(() => new Vector3(0, (box.max.y - box.min.y) * 0.42, 0), [box]);

  // Khoảng cách để cả xe nằm gọn trong khung, tính theo góc nhìn hẹp hơn (dọc hoặc ngang)
  const fitDistance = useMemo(() => {
    const radius = box.getSize(new Vector3()).length() / 2;
    const vFov = (FOV * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (size.width / Math.max(size.height, 1)));
    return (radius / Math.sin(Math.min(vFov, hFov) / 2)) * 0.86;
  }, [box, size.width, size.height]);

  // Màu sơn: lần đầu đặt ngay, các lần sau chuyển mượt (tắt khi người dùng giảm chuyển động)
  const firstPaint = useRef(true);
  useEffect(() => {
    paint?.setTarget(color.paint, color.roofHex, firstPaint.current || reducedMotion);
    firstPaint.current = false;
    invalidate();
  }, [paint, color, reducedMotion, invalidate]);

  // Camera: đặt góc mặc định và giới hạn zoom theo kích thước xe
  const placeCamera = useCallback(
    (transition: boolean) => {
      const c = controls.current;
      if (!c) return;
      c.minDistance = fitDistance * Math.min(0.55, FOCUS_DISTANCE);
      c.maxDistance = fitDistance * 1.6;
      const position = new Vector3().setFromSphericalCoords(
        fitDistance,
        DEFAULT_POLAR,
        DEFAULT_AZIMUTH,
      );
      position.add(target);
      void c.setLookAt(
        position.x,
        position.y,
        position.z,
        target.x,
        target.y,
        target.z,
        transition,
      );
    },
    [fitDistance, target],
  );
  useEffect(() => placeCamera(false), [placeCamera]);

  // Bay tới hotspot: nhìn vào điểm từ phía ngoài xe, cùng hướng với mặt có điểm đó
  const focusHotspot = useCallback(
    (spot: Hotspot, transition: boolean) => {
      const c = controls.current;
      if (!c) return;
      const [x, y, z] = spot.position;
      const azimuth = spot.normal
        ? Math.atan2(spot.normal[0], spot.normal[2]) || c.azimuthAngle
        : Math.atan2(x, z);
      const position = new Vector3()
        .setFromSphericalCoords(fitDistance * FOCUS_DISTANCE, spot.polar ?? FOCUS_POLAR, azimuth)
        .add(new Vector3(x, y, z));
      void c.setLookAt(position.x, position.y, position.z, x, y, z, transition);
    },
    [fitDistance],
  );

  const spot = vehicle.hotspots.find((h) => h.id === activeHotspot);
  const focusedOnce = useRef(false);
  useEffect(() => {
    if (spot) {
      focusHotspot(spot, !reducedMotion);
      focusedOnce.current = true;
    } else if (focusedOnce.current) {
      // Bỏ chọn: về góc mặc định (lần đầu không chạy để khỏi đè lên placeCamera ở trên)
      placeCamera(!reducedMotion);
    }
    invalidate();
  }, [spot, focusHotspot, placeCamera, reducedMotion, invalidate]);

  useEffect(() => {
    // Mặt phẳng cắt theo kích thước xe: tránh nhấp nháy z-fighting ở chi tiết nhỏ
    const camera = getState().camera as PerspectiveCamera;
    camera.near = Math.max(0.05, length / 100);
    camera.far = length * 20;
    camera.updateProjectionMatrix();
  }, [getState, length]);

  // API cho nút điều khiển và bàn phím ở lớp giao diện
  useEffect(() => {
    apiRef.current = {
      reset: () => {
        onSelectHotspot(null);
        placeCamera(true);
      },
      zoom: (dir) => void controls.current?.dolly(dir * fitDistance * 0.18, true),
      rotate: (angle) => void controls.current?.rotate(angle, 0, true),
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, fitDistance, placeCamera, onSelectHotspot]);

  // Tự xoay khi không thao tác; dừng khi đang kéo, ngoài màn hình, tab ẩn hoặc reduced motion
  const lastInteraction = useRef(0);
  // Đang xem một hotspot thì đứng yên để người dùng đọc mô tả
  const rotating = autoRotate && active && !reducedMotion && !spot;
  useEffect(() => {
    if (rotating) invalidate();
  }, [rotating, invalidate]);

  const readyFired = useRef(false);
  useEffect(() => invalidate(), [showHotspots, invalidate]);

  useFrame(({ camera, size }, delta) => {
    if (hotspotEls.current.size > 0) {
      placeHotspots(vehicle.hotspots, hotspotEls.current, camera, size.width, size.height);
    }
    const dt = Math.min(delta, 0.1); // tab vừa quay lại: không nhảy cóc
    let again = false;
    if (paint?.step(dt)) again = true;
    if (rotating && controls.current) {
      if (performance.now() - lastInteraction.current > IDLE_BEFORE_ROTATE) {
        void controls.current.rotate(AUTO_ROTATE_SPEED * dt, 0, false);
      }
      again = true;
    }
    if (again) invalidate();
    if (!readyFired.current) {
      readyFired.current = true;
      // Khung hình đầu đã vẽ xong mới báo sẵn sàng để ảnh placeholder mờ dần mà không chớp
      requestAnimationFrame(() => onReady());
    }
  });

  const { ACTION } = CameraControlsImpl;

  return (
    <>
      <primitive object={model} />
      <ContactShadows
        position={[0, 0.002, 0]}
        scale={length * 1.5}
        far={length * 0.4}
        blur={2.4}
        opacity={0.62}
        resolution={1024}
        frames={1}
        color="#1a1d22"
      />
      <StudioEnvironment />
      <CameraControls
        ref={controls}
        makeDefault
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.485}
        smoothTime={0.35}
        draggingSmoothTime={0.12}
        // Không chiếm con lăn chuột (để cuộn trang); zoom bằng nút hoặc chụm hai ngón
        mouseButtons={{
          left: ACTION.ROTATE,
          middle: ACTION.NONE,
          right: ACTION.NONE,
          wheel: ACTION.NONE,
        }}
        touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
        onStart={() => {
          lastInteraction.current = Number.POSITIVE_INFINITY;
        }}
        onEnd={() => {
          lastInteraction.current = performance.now();
          invalidate();
        }}
      />
    </>
  );
}

const projected = new Vector3();
const toCamera = new Vector3();
const outward = new Vector3();

/**
 * Đặt nút hotspot theo vị trí điểm trên màn hình. Điểm quay ra phía sau xe (so với camera) thì ẩn và
 * không bấm/tab được, tránh nút "xuyên" qua thân xe. Ghi thẳng vào DOM, không render lại React.
 */
function placeHotspots(
  spots: Hotspot[],
  els: Map<string, HTMLElement>,
  camera: Camera,
  width: number,
  height: number,
) {
  for (const spot of spots) {
    const el = els.get(spot.id);
    if (!el) continue;
    const [x, y, z] = spot.position;
    if (spot.normal) outward.set(...spot.normal);
    else outward.set(x, 0, z);
    outward.normalize();
    toCamera.set(x, y, z).negate().add(camera.position).normalize();
    const facing = toCamera.dot(outward) > 0.05;
    projected.set(x, y, z).project(camera);
    const left = ((projected.x + 1) / 2) * width;
    const top = ((1 - projected.y) / 2) * height;
    el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    if (el.dataset.hidden !== String(!facing)) {
      el.dataset.hidden = String(!facing);
      el.tabIndex = facing ? 0 : -1;
    }
  }
}

/**
 * Studio sáng: soft box lớn trên nóc, hai dải đèn hai bên, đèn viền phía sau. Nền xám sáng để sơn trắng
 * vẫn trắng ở vùng không có soft box (nền tối làm sơn trắng ngả xám, ốp nhựa đen mất khối).
 */
function StudioEnvironment() {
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
