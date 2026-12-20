"use client";

/**
 * Sân khấu 3D của trang chủ: xe đứng trên bàn xoay, tự xoay chậm, kéo ngang để xoay.
 * Đổi mẫu: xe cũ lướt ra một bên, xe mới lướt vào từ phía bên kia kèm nửa vòng xoay rồi dừng
 * (hướng theo nút trước/sau). Cuộn trang làm bàn xoay quay thêm theo vận tốc cuộn.
 *
 * Module kéo theo three + drei nên chỉ nạp bằng next/dynamic khi section sắp vào màn hình
 * (xem components/home/showroom.tsx). Bóng dưới xe là một mặt phẳng gradient (không render
 * bóng đổ theo khung hình) để giữ nhẹ khi xe chuyển động liên tục.
 */
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import {
  Box3,
  CanvasTexture,
  Group,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  SRGBColorSpace,
  Vector3,
  type Object3D,
} from "three";
import type { Vehicle3D, VehicleColor } from "@/data/vehicles-3d";
import { createCarPaint, type CarPaint } from "./car-paint";
import { DRACO_PATH, fixBlackMetal, StudioEnvironment } from "./studio";

export interface ShowroomSceneProps {
  /** null: mẫu đang chọn không có model (trang hiện ảnh), xe đang đứng lướt ra khỏi sân khấu */
  vehicle: Vehicle3D | null;
  /** Màu đang chọn; xe không có màu này thì dùng màu đầu tiên của xe */
  color: VehicleColor | null;
  /** 1: vừa bấm "sau" (xe mới vào từ phải), -1: "trước" */
  direction: number;
  /** Góc nhìn ngang (radian, 0 = thẳng đầu xe). Ô tô ~0.6 (3/4 đầu xe), xe máy gần nhìn ngang */
  azimuth: number;
  /** Section đang trong màn hình: chỉ khi đó mới vẽ liên tục */
  active: boolean;
  reducedMotion: boolean;
  /** Vận tốc cuộn trang (px/khung hình), cảnh đọc mỗi khung hình */
  scrollVelocity: RefObject<number>;
  /** Model sắp cần (xe kế bên): tải trước để đổi mẫu không phải chờ */
  preload: string[];
  /** Xe hiện tại đã vẽ xong khung đầu */
  onReady(slug: string): void;
}

const FOV = 26;
const POLAR = 1.36; // mắt hơi cao hơn nóc xe
const AUTO_SPEED = 0.16; // rad/giây
const IDLE_BEFORE_AUTO = 2200; // ms
const ENTER_MS = 1300;
const LEAVE_MS = 750;

export default function ShowroomScene(props: ShowroomSceneProps) {
  return (
    <Canvas
      frameloop={props.active ? "always" : "never"}
      dpr={[1, 1.6]}
      camera={{ fov: FOV, near: 0.05, far: 60, position: [6, 2, 7] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1;
      }}
      // Kéo ngang để xoay, kéo dọc vẫn cuộn trang trên điện thoại
      className="cursor-grab touch-pan-y active:cursor-grabbing"
    >
      <Turntable {...props}>
        <Slots {...props} />
      </Turntable>
      <StudioEnvironment />
    </Canvas>
  );
}

/** Bàn xoay: kéo ngang để xoay (có quán tính), tự xoay khi không thao tác, quay thêm theo vận tốc cuộn */
function Turntable({
  active,
  reducedMotion,
  scrollVelocity,
  children,
}: ShowroomSceneProps & { children: ReactNode }) {
  const group = useRef<Group>(null);
  const getState = useThree((s) => s.get);
  const drag = useRef({ dragging: false, lastX: 0, velocity: 0, lastInput: 0 });

  useEffect(() => {
    const el = getState().gl.domElement;
    const s = drag.current;
    const down = (e: PointerEvent) => {
      s.dragging = true;
      s.lastX = e.clientX;
      s.velocity = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!s.dragging || !group.current) return;
      const dx = e.clientX - s.lastX;
      s.lastX = e.clientX;
      const angle = (dx / Math.max(el.clientWidth, 1)) * Math.PI * 1.6;
      group.current.rotation.y += angle;
      s.velocity = angle * 60;
      s.lastInput = performance.now();
    };
    const up = (e: PointerEvent) => {
      s.dragging = false;
      s.lastInput = performance.now();
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [getState]);

  useFrame((_, delta) => {
    const t = group.current;
    const s = drag.current;
    if (!t || !active || s.dragging) return;
    const dt = Math.min(delta, 0.1);
    // Quán tính sau khi thả tay
    if (Math.abs(s.velocity) > 0.001) {
      t.rotation.y += s.velocity * dt;
      s.velocity *= Math.pow(0.04, dt);
    }
    if (reducedMotion) return;
    if (performance.now() - s.lastInput > IDLE_BEFORE_AUTO) t.rotation.y += AUTO_SPEED * dt;
    // Cuộn trang: bàn xoay "bắt" theo nhịp cuộn
    t.rotation.y += (scrollVelocity.current ?? 0) * 0.0009;
  });

  return <group ref={group}>{children}</group>;
}

interface Slot {
  key: number;
  vehicle: Vehicle3D;
  /** Hướng vào / ra */
  dir: number;
  leaving: boolean;
}

/** Danh sách xe đang trên sân khấu: xe hiện tại + xe vừa rời đi (đang lướt ra) */
function Slots(props: ShowroomSceneProps) {
  const { vehicle, direction } = props;
  const [slots, setSlots] = useState<Slot[]>(() =>
    vehicle ? [{ key: 0, vehicle, dir: 0, leaving: false }] : [],
  );
  const [shown, setShown] = useState(vehicle);
  // Đổi xe: đánh dấu xe cũ là đang rời đi, thêm xe mới (cập nhật state trong lúc render theo
  // khuyến nghị của React thay vì effect)
  if (shown !== vehicle) {
    setShown(vehicle);
    setSlots((prev) => [
      ...prev.filter((s) => !s.leaving).map((s) => ({ ...s, leaving: true, dir: direction })),
      ...(vehicle
        ? [
            {
              key: Math.max(0, ...prev.map((s) => s.key)) + 1,
              vehicle,
              dir: direction,
              leaving: false,
            },
          ]
        : []),
    ]);
  }

  useEffect(() => {
    for (const url of props.preload) useGLTF.preload(url, DRACO_PATH);
  }, [props.preload]);

  return (
    <>
      {slots.map((s) => (
        <Suspense key={s.key} fallback={null}>
          <CarSlot
            slot={s}
            scene={props}
            onGone={() => setSlots((prev) => prev.filter((p) => p.key !== s.key))}
          />
        </Suspense>
      ))}
      {/* Xe mới chưa tải xong thì camera giữ nguyên khoảng cách cũ */}
      {vehicle && (
        <Suspense fallback={null}>
          <CameraRig vehicle={vehicle} azimuth={props.azimuth} />
        </Suspense>
      )}
    </>
  );
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;

function CarSlot({
  slot,
  scene: { color, reducedMotion, onReady },
  onGone,
}: {
  slot: Slot;
  scene: ShowroomSceneProps;
  onGone(): void;
}) {
  const { vehicle } = slot;
  const { scene } = useGLTF(vehicle.modelUrl, DRACO_PATH);
  const group = useRef<Group>(null);

  const { model, paint, length, width } = useMemo(() => {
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
    const size = new Box3().setFromObject(model, true).getSize(new Vector3());
    return { model, paint, length: size.z, width: size.x };
  }, [scene, vehicle.paintMaterial, vehicle.roofFromY]);
  useEffect(() => () => paint?.dispose(), [paint]);

  // Màu: xe mới nhận ngay màu đang chọn (nếu xe có màu đó), sau đó đổi màu thì chuyển mượt
  const own = vehicle.colors.find((c) => c.id === color?.id) ?? vehicle.colors[0]!;
  const firstPaint = useRef(true);
  useEffect(() => {
    if (slot.leaving) return;
    paint?.setTarget(own.paint, own.roofHex, firstPaint.current || reducedMotion);
    firstPaint.current = false;
  }, [paint, own, reducedMotion, slot.leaving]);

  const shadow = useMemo(() => shadowTexture(), []);
  useEffect(() => () => shadow.dispose(), [shadow]);

  // Hoạt ảnh vào/ra: trượt theo trục ngang của màn hình (vuông góc hướng nhìn), kèm xoay
  const anim = useRef({ start: -1, leaveStart: -1, readyFired: false });
  const right = useMemo(() => new Vector3(), []);
  useFrame(({ camera }, delta) => {
    const g = group.current;
    if (!g) return;
    const now = performance.now();
    const a = anim.current;
    if (a.start < 0) a.start = now;
    paint?.step(Math.min(delta, 0.1));
    // Trục ngang màn hình trong hệ toạ độ thế giới
    right.set(camera.matrixWorld.elements[0]!, 0, camera.matrixWorld.elements[2]!).normalize();
    const travel = Math.max(length, 3) * 1.25;

    let offset = 0;
    let spin = 0;
    let scale = 1;
    if (slot.leaving) {
      if (a.leaveStart < 0) a.leaveStart = now;
      const p = reducedMotion ? 1 : Math.min((now - a.leaveStart) / LEAVE_MS, 1);
      const e = easeInCubic(p);
      offset = -slot.dir * travel * e;
      spin = -slot.dir * 0.5 * e;
      scale = 1 - 0.12 * e;
      if (p >= 1) {
        g.visible = false;
        onGone();
        return;
      }
    } else if (slot.dir !== 0 && !reducedMotion) {
      const p = Math.min((now - a.start) / ENTER_MS, 1);
      const e = easeOutCubic(p);
      offset = slot.dir * travel * (1 - e);
      spin = slot.dir * 1.1 * (1 - e);
      scale = 0.9 + 0.1 * e;
    }
    // Đặt trong hệ của bàn xoay: đổi offset thế giới sang toạ độ cục bộ của nhóm cha
    right.multiplyScalar(offset).applyAxisAngle(UP, -(g.parent?.rotation.y ?? 0));
    g.position.set(right.x, 0, right.z);
    g.rotation.y = spin;
    g.scale.setScalar(scale);

    if (!slot.leaving && !a.readyFired) {
      a.readyFired = true;
      requestAnimationFrame(() => onReady(vehicle.slug));
    }
  });

  return (
    <group ref={group}>
      <primitive object={model} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} scale={[width * 1.7, length * 1.35, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} opacity={0.7} />
      </mesh>
    </group>
  );
}

const UP = new Vector3(0, 1, 0);

/** Bóng mềm hình elip dưới xe: gradient tròn vẽ một lần lên canvas */
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "rgba(10,12,16,0.55)");
  g.addColorStop(0.45, "rgba(10,12,16,0.32)");
  g.addColorStop(1, "rgba(10,12,16,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Camera cố định góc, khoảng cách khớp theo kích thước xe hiện tại (đo từ file model), chuyển mượt
 * khi đổi xe để xe nhỏ (VF 3, xe máy) và xe lớn (VF 9) đều đầy khung.
 */
function CameraRig({ vehicle, azimuth }: { vehicle: Vehicle3D; azimuth: number }) {
  const { scene } = useGLTF(vehicle.modelUrl, DRACO_PATH);
  const size = useThree((s) => s.size);
  const target = useMemo(() => {
    const dims = new Box3().setFromObject(scene, true).getSize(new Vector3());
    const vFov = (FOV * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (size.width / Math.max(size.height, 1)));
    // Bàn xoay quay đủ hướng: bề ngang lớn nhất ≈ đường chéo mặt bằng
    const across = Math.hypot(dims.z, dims.x) * 0.9;
    const elevation = Math.PI / 2 - POLAR;
    const tall = dims.y * Math.cos(elevation) + dims.z * Math.sin(elevation);
    const distance =
      Math.max(across / 2 / Math.tan(hFov / 2), tall / 2 / Math.tan(vFov / 2)) * 1.3 +
      dims.z * 0.15;
    return { distance, lookY: dims.y * 0.36, length: dims.z };
  }, [scene, size.width, size.height]);

  const current = useRef<{ distance: number; lookY: number } | null>(null);
  const look = useMemo(() => new Vector3(), []);
  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera;
    const c = (current.current ??= { ...target });
    const k = 1 - Math.pow(0.02, Math.min(delta, 0.1));
    c.distance += (target.distance - c.distance) * k;
    c.lookY += (target.lookY - c.lookY) * k;
    look.set(0, c.lookY, 0);
    camera.position.setFromSphericalCoords(c.distance, POLAR, azimuth).add(look);
    camera.lookAt(look);
    camera.near = Math.max(0.05, target.length / 100);
    camera.far = target.length * 30;
    camera.updateProjectionMatrix();
  });
  return null;
}
