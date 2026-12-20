#!/usr/bin/env node
/**
 * Dựng model 3D cách điệu (tự làm, không tải từ internet) cho các xe VinFast chưa có model CC BY.
 *
 *   node scripts/build-car-models.mjs            # dựng tất cả
 *   node scripts/build-car-models.mjs vf-8 vf-7  # chỉ một số xe
 *   OUT_DIR=... node scripts/build-car-models.mjs  # ghi ra thư mục khác (mặc định public/models)
 *
 * Cách làm:
 * - Thân xe là một trường khoảng cách có dấu (SDF): giao trơn của (1) dáng hông xe lấy từ ảnh
 *   sản phẩm nhìn ngang (đã hiệu chỉnh phối cảnh, toạ độ ghi sẵn ở PROFILES cuối file), (2) mặt cắt
 *   ngang (thân dưới + khoang kính thu hẹp dần lên mui), (3) hình chiếu bằng bo góc; trừ hốc bánh.
 *   Lưới tạo bằng Surface Nets rồi chiếu đỉnh về đúng mặt, pháp tuyến lấy từ gradient (mặt sơn mịn).
 * - Kính, đèn, ốp đen, viền crôm... là các vùng trên bề mặt thân: tam giác bị cắt đúng theo đường
 *   biên của vùng (không răng cưa) rồi gán vật liệu.
 * - Bánh xe, gương, logo V dựng bằng hình học thủ tục.
 * Quy ước giống scripts/optimize-models.mjs: đơn vị mét, tâm xe ở gốc, bánh chạm y = 0, đầu xe
 * hướng +z. Vật liệu sơn tên "Car_Paint" (VehicleViewer đổi màu lúc chạy); mui hai tông dùng
 * roofFromY in ra cuối mỗi xe (phần sơn cao hơn mức này là mui).
 */
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { draco } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { MeshoptSimplifier } from "meshoptimizer";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = process.env.OUT_DIR
  ? path.resolve(process.env.OUT_DIR)
  : path.join(ROOT, "public", "models");

// ---------------------------------------------------------------- toán
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function smin(a, b, k) {
  if (k <= 0) return Math.min(a, b);
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return mix(b, a, h) - k * h * (1 - h);
}
function smax(a, b, k) {
  if (k <= 0) return Math.max(a, b);
  const h = clamp(0.5 - (0.5 * (b - a)) / k, 0, 1);
  return mix(b, a, h) + k * h * (1 - h);
}
/** Nội suy tuyến tính theo bảng [[x, y], ...] (x tăng dần) */
function lerpTable(tab, x) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (x <= tab[i][0]) {
      const [x0, y0] = tab[i - 1];
      const [x1, y1] = tab[i];
      return mix(y0, y1, sstep(0, 1, (x - x0) / (x1 - x0)) * 0.5 + ((x - x0) / (x1 - x0)) * 0.5);
    }
  }
  return tab[tab.length - 1][1];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// ---------------------------------------------------------------- trường 2D
/** Khoảng cách có dấu tới đa giác kín [[u, v], ...] (âm ở trong) */
function polySD(pts, u, v) {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j];
    const [bx, by] = pts[i];
    const ex = bx - ax;
    const ey = by - ay;
    const wx = u - ax;
    const wy = v - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1);
    const dx = wx - ex * t;
    const dy = wy - ey * t;
    d = Math.min(d, dx * dx + dy * dy);
    if (ay > v !== by > v && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -Math.sqrt(d) : Math.sqrt(d);
}
/** Khoảng cách có dấu tới đường gấp khúc hở (dấu theo phía trái/phải của đoạn gần nhất) */
function lineSD(pts, u, v) {
  let best = Infinity;
  let sign = 1;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const ex = bx - ax;
    const ey = by - ay;
    const wx = u - ax;
    const wy = v - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1);
    const dx = wx - ex * t;
    const dy = wy - ey * t;
    const d = dx * dx + dy * dy;
    if (d < best) {
      best = d;
      sign = ex * wy - ey * wx >= 0 ? 1 : -1;
    }
  }
  return Math.sqrt(best) * sign;
}

/**
 * Lưới 2D chứa khoảng cách có dấu của một đa giác, làm mờ Gauss để bo mềm các đỉnh,
 * lấy mẫu bicubic (gradient liên tục nên pháp tuyến mặt sơn không bị gợn).
 */
function polyGrid(pts, h, blur) {
  let u0 = Infinity;
  let v0 = Infinity;
  let u1 = -Infinity;
  let v1 = -Infinity;
  for (const [u, v] of pts) {
    u0 = Math.min(u0, u);
    v0 = Math.min(v0, v);
    u1 = Math.max(u1, u);
    v1 = Math.max(v1, v);
  }
  const pad = 0.25;
  u0 -= pad;
  v0 -= pad;
  u1 += pad;
  v1 += pad;
  const nu = Math.ceil((u1 - u0) / h) + 1;
  const nv = Math.ceil((v1 - v0) / h) + 1;
  let g = new Float32Array(nu * nv);
  // Khoảng cách theo từng hàng: tính dấu bằng quét giao điểm, độ lớn bằng duyệt đoạn
  for (let j = 0; j < nv; j++) {
    const v = v0 + j * h;
    for (let i = 0; i < nu; i++) g[j * nu + i] = polySD(pts, u0 + i * h, v);
  }
  if (blur > 0) {
    const s = blur / h;
    const r = Math.ceil(s * 3);
    const k = [];
    let ks = 0;
    for (let i = -r; i <= r; i++) {
      const w = Math.exp(-(i * i) / (2 * s * s));
      k.push(w);
      ks += w;
    }
    for (let i = 0; i < k.length; i++) k[i] /= ks;
    const tmp = new Float32Array(nu * nv);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        let a = 0;
        for (let q = -r; q <= r; q++) a += k[q + r] * g[j * nu + clamp(i + q, 0, nu - 1)];
        tmp[j * nu + i] = a;
      }
    const out = new Float32Array(nu * nv);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        let a = 0;
        for (let q = -r; q <= r; q++) a += k[q + r] * tmp[clamp(j + q, 0, nv - 1) * nu + i];
        out[j * nu + i] = a;
      }
    g = out;
  }
  const at = (i, j) => g[clamp(j, 0, nv - 1) * nu + clamp(i, 0, nu - 1)];
  const cr = (p0, p1, p2, p3, t) =>
    p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  return (u, v) => {
    let extra = 0;
    const uc = clamp(u, u0, u1);
    const vc = clamp(v, v0, v1);
    if (uc !== u || vc !== v) extra = Math.hypot(u - uc, v - vc);
    const fu = (uc - u0) / h;
    const fv = (vc - v0) / h;
    const i = Math.min(Math.floor(fu), nu - 2);
    const j = Math.min(Math.floor(fv), nv - 2);
    const tu = fu - i;
    const tv = fv - j;
    const row = (jj) => cr(at(i - 1, jj), at(i, jj), at(i + 1, jj), at(i + 2, jj), tu);
    return cr(row(j - 1), row(j), row(j + 1), row(j + 2), tv) + extra;
  };
}

// ---------------------------------------------------------------- lưới tam giác
class Mesh {
  constructor() {
    this.P = []; // x,y,z phẳng
    this.N = [];
    this.I = [];
  }
  get vcount() {
    return this.P.length / 3;
  }
  vert(p, n) {
    this.P.push(p[0], p[1], p[2]);
    this.N.push(n ? n[0] : 0, n ? n[1] : 0, n ? n[2] : 0);
    return this.vcount - 1;
  }
  tri(a, b, c) {
    this.I.push(a, b, c);
  }
  /** Ghép lưới khác vào, có thể biến đổi bằng hàm (p, n) => [p', n'] */
  append(m, xf) {
    const base = this.vcount;
    for (let i = 0; i < m.vcount; i++) {
      let p = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]];
      let n = [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]];
      if (xf) [p, n] = xf(p, n);
      this.vert(p, n);
    }
    const flip = xf && xf.flip;
    for (let i = 0; i < m.I.length; i += 3) {
      if (flip) this.tri(base + m.I[i], base + m.I[i + 2], base + m.I[i + 1]);
      else this.tri(base + m.I[i], base + m.I[i + 1], base + m.I[i + 2]);
    }
    return this;
  }
  /** Pháp tuyến trơn theo diện tích mặt (cho chi tiết thủ tục) */
  smoothNormals() {
    const N = new Float64Array(this.P.length);
    for (let i = 0; i < this.I.length; i += 3) {
      const [a, b, c] = [this.I[i], this.I[i + 1], this.I[i + 2]];
      const pa = this.p(a);
      const n = cross(sub(this.p(b), pa), sub(this.p(c), pa));
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v * 3 + k] += n[k];
    }
    for (let v = 0; v < this.vcount; v++) {
      const n = norm([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]);
      this.N[v * 3] = n[0];
      this.N[v * 3 + 1] = n[1];
      this.N[v * 3 + 2] = n[2];
    }
    return this;
  }
  p(i) {
    return [this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]];
  }
  n(i) {
    return [this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2]];
  }
}

/** Bộ sưu tập lưới theo tên vật liệu */
class Parts {
  constructor() {
    this.byMat = new Map();
  }
  get(mat) {
    if (!this.byMat.has(mat)) this.byMat.set(mat, new Mesh());
    return this.byMat.get(mat);
  }
  add(mat, mesh, xf) {
    this.get(mat).append(mesh, xf);
  }
  merge(other, xf) {
    for (const [mat, m] of other.byMat) this.add(mat, m, xf);
  }
  get triangles() {
    let n = 0;
    for (const m of this.byMat.values()) n += m.I.length / 3;
    return n;
  }
}

// Phép biến đổi: đối xứng qua mặt phẳng x = 0 (đảo chiều tam giác)
const mirrorX = Object.assign(
  (p, n) => [
    [-p[0], p[1], p[2]],
    [-n[0], n[1], n[2]],
  ],
  { flip: true },
);
function transformXF(origin, ex, ey, ez) {
  return (p, n) => [
    add(origin, add(add(scl(ex, p[0]), scl(ey, p[1])), scl(ez, p[2]))),
    norm(add(add(scl(ex, n[0]), scl(ey, n[1])), scl(ez, n[2]))),
  ];
}

// ---------------------------------------------------------------- SDF -> lưới (Surface Nets)
function gradient(f, x, y, z, e = 0.0015) {
  return [
    (f(x + e, y, z) - f(x - e, y, z)) / (2 * e),
    (f(x, y + e, z) - f(x, y - e, z)) / (2 * e),
    (f(x, y, z + e) - f(x, y, z - e)) / (2 * e),
  ];
}
function project(f, p, maxMove) {
  let [x, y, z] = p;
  const o = [x, y, z];
  for (let it = 0; it < 6; it++) {
    const d = f(x, y, z);
    if (Math.abs(d) < 1e-6) break;
    const g = gradient(f, x, y, z);
    const gg = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1;
    x -= (d * g[0]) / gg;
    y -= (d * g[1]) / gg;
    z -= (d * g[2]) / gg;
  }
  const mv = Math.hypot(x - o[0], y - o[1], z - o[2]);
  if (maxMove && mv > maxMove) {
    const s = maxMove / mv;
    return [o[0] + (x - o[0]) * s, o[1] + (y - o[1]) * s, o[2] + (z - o[2]) * s];
  }
  return [x, y, z];
}

/**
 * Surface Nets trên lưới đều. `symX`: trường đối xứng qua x = 0 (chỉ tính nửa x >= 0).
 * Trả về Mesh (pháp tuyến = gradient chuẩn hoá).
 */
function polygonize(f, bmin, bmax, h, { symX = false } = {}) {
  let x0 = bmin[0];
  let nx = Math.ceil((bmax[0] - bmin[0]) / h) + 1;
  if (symX) {
    const half = Math.ceil(Math.max(-bmin[0], bmax[0]) / h);
    x0 = -half * h;
    nx = half * 2 + 1;
  }
  const ny = Math.ceil((bmax[1] - bmin[1]) / h) + 1;
  const nz = Math.ceil((bmax[2] - bmin[2]) / h) + 1;
  const [y0, z0] = [bmin[1], bmin[2]];
  const V = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * h;
        if (symX && x < -1e-9) continue;
        V[id(i, j, k)] = f(x, y0 + j * h, z0 + k * h);
      }
  if (symX)
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < (nx - 1) / 2; i++) V[id(i, j, k)] = V[id(nx - 1 - i, j, k)];
  // Biên lưới luôn ở ngoài
  const cellV = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const cid = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k);
  const mesh = new Mesh();
  const corners = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ];
  const edges = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  const cv = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          cv[c] = V[id(i + corners[c][0], j + corners[c][1], k + corners[c][2])];
          if (cv[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let cnt = 0;
        for (const [a, b] of edges) {
          if (cv[a] < 0 === cv[b] < 0) continue;
          const t = cv[a] / (cv[a] - cv[b]);
          sx += corners[a][0] + (corners[b][0] - corners[a][0]) * t;
          sy += corners[a][1] + (corners[b][1] - corners[a][1]) * t;
          sz += corners[a][2] + (corners[b][2] - corners[a][2]) * t;
          cnt++;
        }
        const p = [x0 + (i + sx / cnt) * h, y0 + (j + sy / cnt) * h, z0 + (k + sz / cnt) * h];
        cellV[cid(i, j, k)] = mesh.vert(project(f, p, h * 0.9));
      }
  const quad = (ca, cb, cc, cd, flip) => {
    let [a, b, c, d] = [cellV[ca], cellV[cb], cellV[cc], cellV[cd]];
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) [b, d] = [d, b];
    // chia theo đường chéo ngắn hơn
    const pa = mesh.p(a);
    const pb = mesh.p(b);
    const pc = mesh.p(c);
    const pd = mesh.p(d);
    const ac = Math.hypot(...sub(pa, pc));
    const bd = Math.hypot(...sub(pb, pd));
    if (ac <= bd) {
      mesh.tri(a, b, c);
      mesh.tri(a, c, d);
    } else {
      mesh.tri(a, b, d);
      mesh.tri(b, c, d);
    }
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const v0 = V[id(i, j, k)];
        const in0 = v0 < 0;
        // cạnh theo x
        if (i < nx - 1 && in0 !== V[id(i + 1, j, k)] < 0)
          quad(cid(i, j - 1, k - 1), cid(i, j, k - 1), cid(i, j, k), cid(i, j - 1, k), !in0);
        if (j < ny - 1 && in0 !== V[id(i, j + 1, k)] < 0)
          quad(cid(i - 1, j, k - 1), cid(i - 1, j, k), cid(i, j, k), cid(i, j, k - 1), !in0);
        if (k < nz - 1 && in0 !== V[id(i, j, k + 1)] < 0)
          quad(cid(i - 1, j - 1, k), cid(i, j - 1, k), cid(i, j, k), cid(i - 1, j, k), !in0);
      }
  // bỏ tam giác suy biến
  const I = [];
  for (let t = 0; t < mesh.I.length; t += 3) {
    const [a, b, c] = [mesh.I[t], mesh.I[t + 1], mesh.I[t + 2]];
    if (a !== b && b !== c && a !== c) I.push(a, b, c);
  }
  mesh.I = I;
  setSdfNormals(mesh, f);
  return mesh;
}
function setSdfNormals(mesh, f) {
  for (let v = 0; v < mesh.vcount; v++) {
    const n = norm(gradient(f, ...mesh.p(v)));
    mesh.N[v * 3] = n[0];
    mesh.N[v * 3 + 1] = n[1];
    mesh.N[v * 3 + 2] = n[2];
  }
}

/**
 * Cắt tam giác theo đường 0 của trường `g(p)` (NaN = không áp dụng): đỉnh mới nằm đúng biên
 * rồi được chiếu lại lên mặt SDF `f`. Nhờ vậy biên vật liệu thẳng, sắc, không răng cưa.
 */
function splitBy(mesh, g, f) {
  const n0 = mesh.vcount;
  const val = new Float64Array(n0);
  for (let v = 0; v < n0; v++) val[v] = g(mesh.p(v));
  const cache = new Map();
  const edgeVert = (a, b) => {
    const key = a < b ? a * 4194304 + b : b * 4194304 + a;
    let v = cache.get(key);
    if (v !== undefined) return v;
    const t = val[a] / (val[a] - val[b]);
    const p = add(mesh.p(a), scl(sub(mesh.p(b), mesh.p(a)), t));
    const edge = Math.hypot(...sub(mesh.p(b), mesh.p(a)));
    v = mesh.vert(f ? project(f, p, edge) : p, mesh.n(a));
    cache.set(key, v);
    return v;
  };
  const out = [];
  const I = mesh.I;
  for (let t = 0; t < I.length; t += 3) {
    const tri = [I[t], I[t + 1], I[t + 2]];
    const fv = tri.map((v) => val[v]);
    if (fv.some((x) => Number.isNaN(x))) {
      out.push(...tri);
      continue;
    }
    const s = fv.map((x) => x < 0);
    if (s[0] === s[1] && s[1] === s[2]) {
      out.push(...tri);
      continue;
    }
    const lone = s[0] === s[1] ? 2 : s[0] === s[2] ? 1 : 0;
    const v0 = tri[lone];
    const v1 = tri[(lone + 1) % 3];
    const v2 = tri[(lone + 2) % 3];
    const m1 = edgeVert(v0, v1);
    const m2 = edgeVert(v0, v2);
    out.push(v0, m1, m2, m1, v1, v2, m1, v2, m2);
  }
  mesh.I = out;
}

/** Tìm điểm trên mặt SDF dọc một tia (dò cầu + chia đôi) */
function raycast(f, o, dir, maxT = 10) {
  let t = 0;
  let prev = f(...o);
  for (let it = 0; it < 2000 && t < maxT; it++) {
    const step = Math.max(Math.abs(prev) * 0.5, 0.002);
    const t2 = t + step;
    const d = f(...add(o, scl(dir, t2)));
    if (d < 0) {
      let a = t;
      let b = t2;
      for (let k = 0; k < 40; k++) {
        const m = (a + b) / 2;
        if (f(...add(o, scl(dir, m))) < 0) b = m;
        else a = m;
      }
      return add(o, scl(dir, (a + b) / 2));
    }
    t = t2;
    prev = d;
  }
  return null;
}

// ---------------------------------------------------------------- thân xe
/**
 * cfg: thông số một xe (xem CARS). Trả về hàm khoảng cách f(x, y, z).
 */
function makeBodySDF(cfg) {
  const sideSharp = polyGrid(cfg.profile, 0.005, cfg.profileBlur ?? 0.01);
  // Mặt trước/sau (cản) lấy từ ảnh có gợn nhỏ: dùng bản làm mờ mạnh hơn để mặt phẳng, phản chiếu mượt
  const sideSoft = polyGrid(cfg.profile, 0.005, cfg.endBlur ?? 0.04);
  const endZ = cfg.endZ ?? 0.34;
  const side = (z, y) => {
    const top = z > 0 ? (cfg.endTopY ?? 0.95) : (cfg.endTopYR ?? 1.15);
    const w =
      sstep(cfg.L / 2 - endZ - 0.12, cfg.L / 2 - endZ, Math.abs(z)) *
      (1 - sstep(top, top + 0.1, y));
    return w <= 0
      ? sideSharp(z, y)
      : w >= 1
        ? sideSoft(z, y)
        : mix(sideSharp(z, y), sideSoft(z, y), w);
  };
  const hw = cfg.W / 2;
  const { sillY, tuck, lean, tumble } = cfg;
  const gNorm = 1 / Math.sqrt(1 + tumble * tumble);
  return (x, y, z) => {
    const ax = Math.abs(x);
    const t = ax / hw;
    // dáng hông (tâm xe) + độ vồng mui/nắp capo theo bề ngang
    // vồng chỉ áp cho mặt trên (capo, mui); mặt đứng đầu/đuôi giữ nguyên để không tạo vệt chéo
    const crown =
      lerpTable(cfg.crown, z) *
      x *
      x *
      sstep(cfg.crownFromY ?? 0.55, (cfg.crownFromY ?? 0.55) + 0.3, y);
    let S = side(z, y + crown);
    S = smax(S, sillY - y, 0.05);
    // mặt cắt ngang
    const belt = lerpTable(cfg.belt, z);
    // phía sau kính lái: thân dưới chuyển dần sang khoang kính (vai xe); phía trước: nắp capo rộng hết
    const cabin = 1 - sstep(cfg.cowlZ - 0.02, cfg.cowlZ + 0.22, z);
    const hip = cfg.hip ? cfg.hip(y, z) : 0;
    const tl = clamp((y - sillY) / (cfg.tuckH ?? 0.34), 0, 1);
    const yMaxW = cfg.yMaxW ?? 0.62;
    const tu = clamp((y - yMaxW) / Math.max(0.1, belt - yMaxW), 0, 1);
    const hwLow = hw - tuck * (1 - tl) * (1 - tl) - lean * tu * tu - (cfg.waist ?? 0) + hip;
    const gw = lerpTable(cfg.greenW, z) - (y - belt) * tumble;
    const sb = cfg.shoulderBlend ?? 0.1;
    const tb = sstep(belt - sb * 0.35, belt + sb * 0.65, y) * cabin;
    const F = (ax - mix(hwLow, Math.min(gw, hwLow), tb)) * gNorm;
    let d = smax(S, F, cfg.kTop);
    // hình chiếu bằng: bo góc đầu/đuôi
    const front = z > 0;
    const bu = sstep(0.5, 1.05, y);
    const zz = front
      ? z + (cfg.bowF + (cfg.bowFTop ?? 0) * bu) * t * t
      : -z + (cfg.bowR + (cfg.bowRTop ?? 0) * bu) * t * t;
    const up = sstep(0.5, 1.05, y);
    const r = front ? cfg.rf + (cfg.rfTop ?? 0) * up : cfg.rr + (cfg.rrTop ?? 0) * up;
    const ez = cfg.L / 2 + 0.04;
    const ex = hw + 0.06;
    const qx = ax - (ex - r);
    const qz = zz - (ez - r);
    const P = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
    d = smax(d, P, cfg.kPlan);
    // hốc bánh
    for (const az of [cfg.zF, cfg.zR]) {
      const rr = Math.hypot(y - (cfg.R + cfg.archLift), z - az);
      const reg = Math.max(rr - cfg.archR, cfg.xWell - ax);
      d = smax(d, -reg, 0.012);
    }
    // hốc lõm (lưới tản nhiệt, cụm đèn): đẩy mặt vào trong theo vùng 2D nhìn từ trước/sau
    for (const rc of cfg.recesses ?? []) {
      if (rc.rear ? z > rc.z : z < rc.z) continue;
      const s2 = rc.sd(ax, y);
      const tw = rc.soft ?? 0.016;
      if (s2 < tw) d += rc.depth * sstep(tw, -tw, s2);
    }
    if (cfg.extraSDF) d = cfg.extraSDF(d, x, y, z);
    return d;
  };
}

// ---------------------------------------------------------------- vùng vật liệu
/**
 * Vùng trên mặt thân xe theo một mặt chiếu:
 *  side: (z, y) cho mặt hông (|x| lớn), front/rear: (x, y), top: (x, z).
 * shape: { poly } đa giác kín, { line, w } dải theo đường gấp khúc, { sd(u, v) } tự định nghĩa.
 * gate(p, n): điều kiện thêm (vị trí/pháp tuyến). Vùng đầu tiên khớp sẽ quyết định vật liệu.
 */
function region(mat, plane, shape, opts = {}) {
  const proj =
    plane === "side"
      ? (p) => [p[2], p[1]]
      : plane === "top"
        ? (p) => [Math.abs(p[0]), p[2]]
        : (p) => [Math.abs(p[0]), p[1]];
  const posGate =
    opts.posGate ??
    (plane === "side"
      ? (p) => Math.abs(p[0]) > (opts.minX ?? 0.3)
      : plane === "front"
        ? (p) => p[2] > (opts.minZ ?? 0)
        : plane === "rear"
          ? (p) => p[2] < (opts.maxZ ?? 0)
          : (p) => p[1] > (opts.minY ?? 0));
  const sideOk = (p) => !opts.sideSign || Math.sign(p[0]) === opts.sideSign;
  let sd;
  const cuts = [];
  if (shape.poly) {
    sd = (u, v) => polySD(shape.poly, u, v);
    cuts.push(sd);
  } else if (shape.line) {
    const w = shape.w;
    const ls = (u, v) => lineSD(shape.line, u, v);
    sd = (u, v) => Math.abs(ls(u, v)) - w;
    cuts.push(ls, sd);
  } else if (shape.ring) {
    // viền (đường khép kín) dày 2w: cắt theo đường giữa rồi theo hai mép
    const rs = shape.ring;
    sd = (u, v) => Math.abs(rs(u, v)) - shape.w;
    cuts.push(rs, sd);
  } else {
    sd = shape.sd;
    cuts.push(sd);
  }
  const grow = opts.grow ?? 0;
  return {
    mat,
    cuts: cuts.map((c) => (p) => (posGate(p) && sideOk(p) ? c(...proj(p)) - grow : NaN)),
    test: (p, n) =>
      posGate(p) && sideOk(p) && (!opts.gate || opts.gate(p, n)) && sd(...proj(p)) - grow < 0,
  };
}
/** Vùng định nghĩa trực tiếp bằng hàm 3D */
function region3(mat, sd, opts = {}) {
  return {
    mat,
    cuts: [(p) => sd(p)],
    test: (p, n) => (!opts.gate || opts.gate(p, n)) && sd(p) < 0,
  };
}
const rrectSD = (cu, cv, hu, hv, r) => (u, v) => {
  const qx = Math.abs(u - cu) - (hu - r);
  const qy = Math.abs(v - cv) - (hv - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

// ---------------------------------------------------------------- chi tiết thủ tục
/** Tiện tròn quanh trục x: profile [[r, x], ...]; hard: chỉ số điểm gãy */
function lathe(profile, segs, { phase = 0 } = {}) {
  // Pháp tuyến hướng ra ngoài nằm bên trái chiều đi của profile trong mặt (r, x):
  // đi theo chiều r tăng ở mặt +x thì pháp tuyến là +x.
  const m = new Mesh();
  const n2 = profile.map((p, i) => {
    const prev = profile[Math.max(0, i - 1)];
    const next = profile[Math.min(profile.length - 1, i + 1)];
    const dr = next[0] - prev[0];
    const dx = next[1] - prev[1];
    const l = Math.hypot(dr, dx) || 1;
    return [-dx / l, dr / l]; // [nr, nx]
  });
  const rings = [];
  for (let s = 0; s <= segs; s++) {
    const th = phase + (s / segs) * Math.PI * 2;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    rings.push(
      profile.map((p, i) =>
        m.vert([p[1], p[0] * c, p[0] * sn], [n2[i][1], n2[i][0] * c, n2[i][0] * sn]),
      ),
    );
  }
  for (let s = 0; s < segs; s++)
    for (let i = 0; i < profile.length - 1; i++) {
      const a = rings[s][i];
      const b = rings[s][i + 1];
      const c = rings[s + 1][i + 1];
      const d = rings[s + 1][i];
      m.tri(a, b, c);
      m.tri(a, c, d);
    }
  return m;
}

/** Đùn đa giác 2D (u, v) theo trục w từ w0 tới w1; tam giác hoá dạng quạt từ tâm cho đa giác lồi */
function extrudeFan(poly, w0, w1, center) {
  const m = new Mesh();
  const c = center ?? [
    poly.reduce((a, p) => a + p[0], 0) / poly.length,
    poly.reduce((a, p) => a + p[1], 0) / poly.length,
  ];
  const top = m.vert([c[0], c[1], w1], [0, 0, 1]);
  const ring = poly.map((p) => m.vert([p[0], p[1], w1], [0, 0, 1]));
  for (let i = 0; i < poly.length; i++) m.tri(top, ring[i], ring[(i + 1) % poly.length]);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = norm([b[1] - a[1], -(b[0] - a[0]), 0]);
    const v = [
      m.vert([a[0], a[1], w0], n),
      m.vert([b[0], b[1], w0], n),
      m.vert([b[0], b[1], w1], n),
      m.vert([a[0], a[1], w1], n),
    ];
    m.tri(v[0], v[1], v[2]);
    m.tri(v[0], v[2], v[3]);
  }
  return m;
}

/** Logo chữ V (crôm) nằm trong mặt (u, v), dày theo +w. Kích thước theo bề rộng */
function vLogo(width, height, stroke, depth) {
  const m = new Mesh();
  const hw = width / 2;
  const hh = height / 2;
  const sx = stroke / Math.cos(Math.atan2(hw, height));
  const outer = [
    [-hw, hh],
    [-hw + sx, hh],
    [0, -hh + stroke * 1.6],
    [hw - sx, hh],
    [hw, hh],
    [0, -hh],
  ];
  // mặt trước: 4 tam giác
  const f = outer.map((p) => m.vert([p[0], p[1], depth], [0, 0, 1]));
  m.tri(f[0], f[5], f[2]);
  m.tri(f[0], f[2], f[1]);
  m.tri(f[4], f[3], f[2]);
  m.tri(f[4], f[2], f[5]);
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i];
    const b = outer[(i + 1) % outer.length];
    const n = norm([-(b[1] - a[1]), b[0] - a[0], 0]);
    const v = [
      m.vert([a[0], a[1], 0], n),
      m.vert([b[0], b[1], 0], n),
      m.vert([b[0], b[1], depth], n),
      m.vert([a[0], a[1], depth], n),
    ];
    m.tri(v[0], v[2], v[1]);
    m.tri(v[0], v[3], v[2]);
  }
  return m;
}

/** Đặt lưới cục bộ (u, v, w) lên điểm p với pháp tuyến nOut (w hướng ra ngoài, v hướng lên) */
function placeOn(p, nOut, offset = 0) {
  const w = norm(nOut);
  let up = [0, 1, 0];
  if (Math.abs(dot(up, w)) > 0.95) up = [0, 0, 1];
  const u = norm(cross(up, w));
  const v = cross(w, u);
  return transformXF(add(p, scl(w, offset)), u, v, w);
}

/**
 * Bánh xe cục bộ: trục x, mặt ngoài hướng +x, tâm ở gốc.
 * spec: { R, width, rim (bán kính vành), spokes, style, twist, spokeW, dish }
 */
function buildWheel(spec) {
  const parts = new Parts();
  const { R, width } = spec;
  const hwT = width / 2;
  const rimR = spec.rim;
  // Lốp: thành lốp phồng, vai lốp bo, ba rãnh dọc trên mặt gai
  const side = (sgn) => {
    const pts = [
      [rimR + 0.004, sgn * (hwT - 0.02)],
      [rimR + 0.018, sgn * (hwT - 0.004)],
      [rimR + (R - rimR) * 0.45, sgn * (hwT + 0.006)],
      [rimR + (R - rimR) * 0.75, sgn * (hwT + 0.002)],
      [R - 0.016, sgn * (hwT - 0.012)],
      [R - 0.004, sgn * (hwT - 0.032)],
    ];
    return sgn > 0 ? pts : pts.reverse();
  };
  const tread = [];
  const grooves = [-0.32, 0, 0.32].map((g) => g * width);
  const gw = 0.006;
  tread.push([R, hwT - 0.045]);
  for (const gx of grooves.slice().reverse()) {
    tread.push([R, gx + gw]);
    tread.push([R - 0.007, gx + gw * 0.7]);
    tread.push([R - 0.007, gx - gw * 0.7]);
    tread.push([R, gx - gw]);
  }
  tread.push([R, -hwT + 0.045]);
  const tp = [...side(1)].sort((a, b) => a[0] - b[0]); // từ vành ra ngoài, phía +x
  const tm = [...side(-1)].sort((a, b) => b[0] - a[0]); // từ mặt gai vào vành, phía -x
  const tyre = lathe([...tp, ...tread, ...tm], 96);
  parts.add("Tire", tyre);

  // Vành: mép vành (crôm/kim loại), lòng vành tối
  const lipOut = hwT - 0.012;
  const lip = lathe(
    [
      [rimR - 0.03, lipOut - 0.004],
      [rimR - 0.012, lipOut + 0.002],
      [rimR + 0.006, lipOut + 0.002],
      [rimR + 0.012, lipOut - 0.01],
    ],
    96,
  );
  parts.add("Rim", lip);
  const barrel = lathe(
    [
      [rimR - 0.03, -hwT + 0.02],
      [rimR - 0.03, lipOut - 0.004],
    ],
    48,
  );
  parts.add("Underbody", barrel);
  // Đĩa phanh + kẹp phanh
  const discR = rimR * 0.72;
  const disc = lathe(
    [
      [discR * 0.42, -0.005],
      [discR, -0.005],
      [discR, -0.035],
      [discR * 0.42, -0.035],
    ],
    48,
  );
  parts.add("Brake", disc);
  const hat = lathe(
    [
      [0, 0.012],
      [discR * 0.44, 0.012],
      [discR * 0.44, -0.02],
    ],
    32,
  );
  parts.add("Brake", hat);
  // kẹp phanh: khối hộp ở phía sau trên
  const cal = extrudeFan(
    [
      [discR * 0.72, -0.07],
      [discR * 1.08, -0.08],
      [discR * 1.1, 0.08],
      [discR * 0.72, 0.07],
    ],
    -0.05,
    0.012,
  );
  // u = bán kính theo hướng (y), v = theo z, w = x
  parts.add(
    "Trim_Black",
    cal,
    transformXF(
      [0, 0, 0],
      [0, Math.cos(0.9), -Math.sin(0.9)],
      [0, Math.sin(0.9), Math.cos(0.9)],
      [1, 0, 0],
    ),
  );
  // Tấm chắn phía trong: không nhìn xuyên qua bánh
  const back = lathe(
    [
      [0, -hwT + 0.02],
      [rimR - 0.03, -hwT + 0.02],
    ],
    48,
  );
  parts.add("Underbody", back);

  // Nan vành
  const n = spec.spokes;
  const hubR = spec.hubR ?? 0.075;
  const rOut = rimR - 0.012;
  const face = lipOut - 0.004;
  const dish = spec.dish ?? 0.03;
  const thick = 0.035;
  const steps = 10;
  const faceX = (r) => face - dish * Math.pow(1 - (r - hubR) / (rOut - hubR), 1.6);
  const spoke = (theta0, wHub, wOut, twist, spread = 0) => {
    // biên trái/phải trong toạ độ cực
    const L = [];
    const Rr = [];
    for (let s = 0; s <= steps; s++) {
      const r = mix(hubR * 0.9, rOut, s / steps);
      const t = s / steps;
      const halfW = mix(wHub, wOut, Math.pow(t, 1.2)) / 2;
      const th = theta0 + spread * Math.pow(t, 0.75) + twist * t * t;
      const a = halfW / r;
      L.push([r, th + a]);
      Rr.push([r, th - a]);
    }
    const toP = ([r, th], x) => [x, r * Math.cos(th), r * Math.sin(th)];
    const m = new Mesh();
    const sides = new Mesh();
    const fl = L.map((q) => m.vert(toP(q, faceX(q[0]))));
    const fr = Rr.map((q) => m.vert(toP(q, faceX(q[0]))));
    for (let s = 0; s < steps; s++) {
      m.tri(fl[s], fr[s], fr[s + 1]);
      m.tri(fl[s], fr[s + 1], fl[s + 1]);
    }
    m.smoothNormals();
    // thành bên + mặt sau
    const wall = (E, flip) => {
      for (let s = 0; s < steps; s++) {
        const a = sides.vert(toP(E[s], faceX(E[s][0])));
        const b = sides.vert(toP(E[s + 1], faceX(E[s + 1][0])));
        const c = sides.vert(toP(E[s + 1], faceX(E[s + 1][0]) - thick));
        const d = sides.vert(toP(E[s], faceX(E[s][0]) - thick));
        if (flip) {
          sides.tri(a, c, b);
          sides.tri(a, d, c);
        } else {
          sides.tri(a, b, c);
          sides.tri(a, c, d);
        }
      }
    };
    wall(L, false);
    wall(Rr, true);
    const bl = L.map((q) => sides.vert(toP(q, faceX(q[0]) - thick)));
    const br = Rr.map((q) => sides.vert(toP(q, faceX(q[0]) - thick)));
    for (let s = 0; s < steps; s++) {
      sides.tri(bl[s], br[s + 1], br[s]);
      sides.tri(bl[s], bl[s + 1], br[s + 1]);
    }
    sides.smoothNormals();
    return { m, sides };
  };
  const style = spec.style ?? "single";
  const groups = style === "twin" ? 2 : 1;
  const count = n;
  for (let i = 0; i < count; i++) {
    const base = (i / count) * Math.PI * 2;
    for (let g = 0; g < groups; g++) {
      const off = groups === 2 ? (g - 0.5) * (spec.pairGap ?? 0.18) : 0;
      const { m, sides } = spoke(base, spec.spokeHub, spec.spokeOut, spec.twist ?? 0, off);
      parts.add("Rim", m);
      parts.add(spec.sideMat ?? "Trim_Black", sides);
    }
  }
  if (spec.steel) {
    // vành thép: đĩa liền có lỗ giả (mặt tối)
    const plate = lathe(
      [
        [hubR, face - 0.004],
        [rimR * 0.6, face - dish * 0.6],
        [rOut, face - dish],
      ],
      48,
    );
    parts.add("Rim", plate);
  }
  // Moay-ơ + chụp giữa + logo V
  const hub = lathe(
    [
      [0, face + 0.008],
      [hubR * 0.62, face + 0.006],
      [hubR, face - 0.002],
      [hubR, face - dish - 0.004],
    ],
    48,
  );
  parts.add("Rim", hub);
  const cap = lathe(
    [
      [0, face + 0.0105],
      [hubR * 0.58, face + 0.0095],
      [hubR * 0.6, face + 0.0065],
    ],
    32,
  );
  parts.add("Trim_Black", cap);
  const logo = vLogo(hubR * 0.62, hubR * 0.42, hubR * 0.11, 0.003);
  parts.add("Chrome", logo, transformXF([face + 0.0102, 0, 0], [0, 0, -1], [0, 1, 0], [1, 0, 0]));
  // ốc bánh
  for (let i = 0; i < 5; i++) {
    const th = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const nut = lathe(
      [
        [0, face + 0.007],
        [0.009, face + 0.005],
        [0.009, face - 0.002],
      ],
      8,
    );
    const c = [0, Math.cos(th) * hubR * 0.78, Math.sin(th) * hubR * 0.78];
    parts.add("Chrome", nut, (p, nn) => [add(p, c), nn]);
  }
  return parts;
}

/** Gương chiếu hậu (phía +x), toạ độ thế giới: gốc tại chân gương trên cửa */
function buildMirror(cfg, base) {
  const ms = cfg.mirror;
  const L = ms.len ?? 0.2;
  const Hh = ms.h ?? 0.11;
  const D = ms.d ?? 0.14;
  const f = (x, y, z) => {
    // hệ cục bộ: x ra ngoài, y lên, z về trước
    const lx = x - base[0];
    const ly = y - base[1];
    const lz = z - base[2];
    // vỏ gương: hộp bo tròn, thuôn về phía ngoài và phía trước
    const cx = lx - (0.05 + L / 2);
    const cy = ly - (ms.lift ?? 0.07);
    const taper = 1 - 0.18 * clamp((cx + L / 2) / L, 0, 1);
    const qz = lz + D * 0.1;
    const hz = (D / 2) * (qz > 0 ? 1 : 1);
    const q = [
      Math.abs(cx) - L / 2 + 0.035,
      Math.abs(cy) - (Hh / 2) * taper + 0.035,
      Math.abs(qz) - hz + 0.035,
    ];
    const box =
      Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) +
      Math.min(Math.max(q[0], q[1], q[2]), 0) -
      0.035;
    // chân gương
    const sq = [
      Math.abs(lx - 0.03) - 0.04,
      Math.abs(ly - 0.025) - 0.02,
      Math.abs(lz + 0.01) - 0.045,
    ];
    const stalk =
      Math.hypot(Math.max(sq[0], 0), Math.max(sq[1], 0), Math.max(sq[2], 0)) +
      Math.min(Math.max(...sq), 0) -
      0.01;
    return smin(box, stalk, 0.02);
  };
  const lo = [base[0] - 0.03, base[1] - 0.06, base[2] - 0.15];
  const hi = [base[0] + 0.32, base[1] + 0.22, base[2] + 0.15];
  const m = polygonize(f, lo, hi, 0.005);
  // vật liệu: mặt sau là kính gương, chân đen, còn lại sơn
  const parts = new Parts();
  const byMat = { Car_Paint: [], Chrome: [], Trim_Black: [] };
  for (let t = 0; t < m.I.length; t += 3) {
    const ids = [m.I[t], m.I[t + 1], m.I[t + 2]];
    const c = scl(ids.map((v) => m.p(v)).reduce(add), 1 / 3);
    const n = norm(ids.map((v) => m.n(v)).reduce(add));
    let mat = "Car_Paint";
    if (c[0] - base[0] < 0.07) mat = "Trim_Black";
    else if (n[2] < -0.55 && c[2] - base[2] < -0.02) mat = "Chrome";
    else if (ms.blackCap) mat = "Trim_Black";
    byMat[mat].push(...ids);
  }
  for (const [mat, I] of Object.entries(byMat)) {
    const sub2 = new Mesh();
    sub2.P = m.P;
    sub2.N = m.N;
    sub2.I = I;
    parts.add(mat, compact(sub2));
  }
  return parts;
}
function compact(m) {
  const map = new Map();
  const out = new Mesh();
  for (const v of m.I) {
    if (!map.has(v)) map.set(v, out.vert(m.p(v), m.n(v)));
    out.I.push(map.get(v));
  }
  return out;
}

// ---------------------------------------------------------------- dựng một xe
async function buildCar(cfg) {
  const t0 = Date.now();
  const f = makeBodySDF(cfg);
  const hw = cfg.W / 2;
  const lo = [-hw - 0.1, cfg.sillY - 0.08, -cfg.L / 2 - 0.12];
  const hi = [hw + 0.1, cfg.H + 0.1, cfg.L / 2 + 0.12];
  const body = polygonize(f, lo, hi, cfg.res ?? +(process.env.RES ?? 0.012), { symX: true });
  const rawTris = body.I.length / 3;
  // cắt theo biên các vùng
  const regions = cfg.regions(cfg, f);
  for (const r of regions) for (const c of r.cuts) splitBy(body, c, f);
  setSdfNormals(body, f);
  // gán vật liệu theo tâm tam giác
  const parts = new Parts();
  const groups = new Map();
  for (let t = 0; t < body.I.length; t += 3) {
    const ids = [body.I[t], body.I[t + 1], body.I[t + 2]];
    const c = scl(ids.map((v) => body.p(v)).reduce(add), 1 / 3);
    const n = norm(ids.map((v) => body.n(v)).reduce(add));
    let mat = null;
    // gầm và lòng hốc bánh
    if (n[1] < -0.55 && c[1] < cfg.sillY + 0.12) mat = "Underbody";
    else {
      for (const az of [cfg.zF, cfg.zR]) {
        const rr = Math.hypot(c[1] - (cfg.R + cfg.archLift), c[2] - az);
        if (rr < cfg.archR + 0.004 && Math.abs(c[0]) < hw - 0.012) mat = "Underbody";
      }
    }
    if (!mat)
      for (const r of regions)
        if (r.test(c, n)) {
          mat = r.mat;
          break;
        }
    mat ??= "Car_Paint";
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push(...ids);
  }
  for (const [mat, I] of groups) {
    const m = new Mesh();
    m.P = body.P;
    m.N = body.N;
    m.I = I;
    parts.add(mat, compact(m));
  }

  await MeshoptSimplifier.ready;
  for (const [mat, m] of parts.byMat)
    parts.byMat.set(mat, simplifyMesh(m, cfg.simplifyErr ?? +(process.env.SIMP ?? 0.0007)));
  // chi tiết gắn thêm
  const hot = {};
  if (cfg.details) cfg.details(cfg, f, parts, hot);
  // gương hai bên
  if (cfg.mirror) {
    const mb = cfg.mirror.base;
    const p = raycast(f, [hw + 0.3, mb[1], mb[0]], [-1, 0, 0]);
    const mp = buildMirror(cfg, [p[0] - 0.01, mb[1], mb[0]]);
    parts.merge(mp);
    parts.merge(mp, mirrorX);
  }
  // logo V trước/sau
  for (const lg of cfg.logos ?? []) {
    const dir = lg.rear ? [0, 0, 1] : [0, 0, -1];
    const o = [0, lg.y, lg.rear ? -cfg.L : cfg.L];
    const p = raycast(f, o, dir, cfg.L * 2);
    if (!p) continue;
    const nrm = norm(gradient(f, ...p));
    const m = vLogo(lg.w, lg.h, lg.stroke ?? lg.w * 0.13, 0.008);
    parts.add("Chrome", m, placeOn(p, nrm, -0.002));
    if (lg.hot) hot[lg.hot] = p;
  }

  // bánh xe
  const wheel = buildWheel(cfg.wheel);
  const wheels = [];
  for (const [name, z, sgn] of [
    ["wheel_FL", cfg.zF, 1],
    ["wheel_FR", cfg.zF, -1],
    ["wheel_RL", cfg.zR, 1],
    ["wheel_RR", cfg.zR, -1],
  ])
    wheels.push({ name, t: [sgn * cfg.trackHalf, cfg.R, z], flip: sgn < 0 });

  // điểm nóng
  const ray = (o, d) => {
    const p = raycast(f, o, d, 10);
    return p && p.map((v) => Math.round(v * 100) / 100);
  };
  const hs = cfg.hotspots;
  const hotspots = {
    vLight: hot.vLight ?? ray([0, hs.vLight[1], cfg.L], [0, 0, -1]),
    headlight: ray([hs.headlight[0], hs.headlight[1], cfg.L], [0, 0, -1]),
    wheel: [
      Math.round((cfg.trackHalf + cfg.wheel.width / 2) * 100) / 100,
      Math.round(cfg.R * 100) / 100,
      Math.round(cfg.zF * 100) / 100,
    ],
    taillight: ray([hs.taillight[0], hs.taillight[1], -cfg.L], [0, 0, 1]),
  };
  if (hs.sunroof) hotspots.sunroof = ray([0, cfg.H + 1, hs.sunroof], [0, -1, 0]);
  if (hotspots.vLight) hotspots.vLight = hotspots.vLight.map((v) => Math.round(v * 100) / 100);
  console.log(
    `    thân: ${rawTris} tam giác Surface Nets -> ${body.I.length / 3} sau khi cắt vùng, sau giảm lưới ${parts.triangles} (${((Date.now() - t0) / 1000).toFixed(1)} s)`,
  );
  return { parts, wheel, wheels, hotspots };
}

/** Giảm lưới (giữ nguyên biên vật liệu) với sai số tuyệt đối err (m) */
function simplifyMesh(m, err) {
  if (m.I.length < 3000) return m;
  // pháp tuyến tham gia sai số: không gộp qua vùng cong (giữ phản chiếu sơn mượt)
  const w = err / 0.025;
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(m.I),
    new Float32Array(m.P),
    3,
    new Float32Array(m.N),
    3,
    [w, w, w],
    null,
    0,
    err,
    ["LockBorder", "ErrorAbsolute"],
  );
  const out = new Mesh();
  out.P = m.P;
  out.N = m.N;
  out.I = Array.from(idx);
  return compact(out);
}

// ---------------------------------------------------------------- vật liệu & ghi glb
const MATERIALS = {
  Car_Paint: { color: [0.8, 0.8, 0.8, 1], metal: 0.4, rough: 0.3 },
  Glass: { color: [0.015, 0.02, 0.025, 1], metal: 0.1, rough: 0.04 },
  Trim_Black: { color: [0.012, 0.012, 0.013, 1], metal: 0, rough: 0.22 },
  Chrome: { color: [0.9, 0.9, 0.92, 1], metal: 1, rough: 0.12 },
  Light_Front: { color: [1, 1, 1, 1], metal: 0, rough: 0.2, emissive: [1, 1, 1] },
  Light_Rear: { color: [0.5, 0.02, 0.02, 1], metal: 0, rough: 0.25, emissive: [1, 0.04, 0.03] },
  Tire: { color: [0.035, 0.035, 0.037, 1], metal: 0, rough: 0.88 },
  Rim: { color: [0.55, 0.56, 0.58, 1], metal: 1, rough: 0.32 },
  Brake: { color: [0.13, 0.13, 0.14, 1], metal: 0.7, rough: 0.55 },
  Underbody: { color: [0.02, 0.02, 0.02, 1], metal: 0, rough: 0.9 },
};

async function writeGlb(cfg, built, file) {
  const doc = new Document();
  doc.createBuffer();
  const mats = {};
  for (const [name, m] of Object.entries(MATERIALS)) {
    const mat = doc
      .createMaterial(name)
      .setBaseColorFactor(m.color)
      .setMetallicFactor(m.metal)
      .setRoughnessFactor(m.rough);
    if (m.emissive) mat.setEmissiveFactor(m.emissive);
    mats[name] = mat;
  }
  const buf = doc.getRoot().listBuffers()[0];
  const meshFrom = (name, parts) => {
    const mesh = doc.createMesh(name);
    for (const [mat, m] of parts.byMat) {
      if (!m.I.length) continue;
      const pos = doc
        .createAccessor()
        .setType("VEC3")
        .setArray(new Float32Array(m.P))
        .setBuffer(buf);
      const nrm = doc
        .createAccessor()
        .setType("VEC3")
        .setArray(new Float32Array(m.N))
        .setBuffer(buf);
      const idx = doc
        .createAccessor()
        .setType("SCALAR")
        .setArray(m.vcount > 65535 ? new Uint32Array(m.I) : new Uint16Array(m.I))
        .setBuffer(buf);
      mesh.addPrimitive(
        doc
          .createPrimitive()
          .setAttribute("POSITION", pos)
          .setAttribute("NORMAL", nrm)
          .setIndices(idx)
          .setMaterial(mats[mat]),
      );
    }
    return mesh;
  };
  const scene = doc.createScene("Scene");
  const root = doc.createNode("vehicle");
  scene.addChild(root);
  root.addChild(doc.createNode("body").setMesh(meshFrom("body", built.parts)));
  const wheelMesh = meshFrom("wheel", built.wheel);
  for (const w of built.wheels) {
    const node = doc.createNode(w.name).setMesh(wheelMesh).setTranslation(w.t);
    if (w.flip) node.setRotation([0, 1, 0, 0]); // quay 180° quanh y: mặt vành hướng ra ngoài
    root.addChild(node);
  }
  // bỏ vật liệu không dùng
  for (const mat of doc.getRoot().listMaterials())
    if (!mat.listParents().some((p) => p.propertyType === "Primitive")) mat.dispose();
  if (!process.env.NODRACO) doc.createExtension(KHRDracoMeshCompression).setRequired(true);
  if (!process.env.NODRACO)
    await doc.transform(
      draco({
        method: "edgebreaker",
        quantizePosition: 14,
        quantizeNormal: 12,
        encodeSpeed: 3,
        decodeSpeed: 5,
      }),
    );
  const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({
    "draco3d.encoder": await draco3d.createEncoderModule(),
    "draco3d.decoder": await draco3d.createDecoderModule(),
  });
  await io.write(file, doc);
  let tris = built.parts.triangles + built.wheel.triangles * 4;
  return {
    tris,
    materials: doc
      .getRoot()
      .listMaterials()
      .map((m) => m.getName()),
  };
}

// ---------------------------------------------------------------- cấu hình từng xe
const prof = (slug) => {
  const a = PROFILES[slug];
  const pts = [];
  for (let i = 0; i < a.length; i += 2) pts.push([a[i] / 1000, a[i + 1] / 1000]);
  return pts;
};

/** Các vùng dùng chung cho SUV/crossover: kính hông, khung kính, cột, ốp gầm, đường cửa... */
function commonRegions(cfg, f, o) {
  const R = [];
  const hw = cfg.W / 2;
  // gương chiếu hậu che khung tam giác
  // kính lái
  if (o.windshield) {
    const ws = o.windshield;
    R.push(
      region3(
        "Glass",
        (p) => {
          const gw = lerpTable(cfg.greenW, p[2]) - (p[1] - lerpTable(cfg.belt, p[2])) * cfg.tumble;
          return Math.max(
            Math.abs(p[0]) - (gw - ws.pillar),
            p[2] - ws.zLow,
            ws.zHigh - p[2],
            ws.yMin - p[1],
          );
        },
        { gate: (p, n) => n[1] > -0.2 },
      ),
    );
  }
  if (o.rearGlass) {
    const rg = o.rearGlass;
    R.push(
      region3(
        "Glass",
        (p) => {
          const gw = lerpTable(cfg.greenW, p[2]) - (p[1] - lerpTable(cfg.belt, p[2])) * cfg.tumble;
          return Math.max(
            Math.abs(p[0]) - (gw - rg.pillar),
            p[1] - rg.yHigh,
            rg.yLow - p[1],
            p[2] - rg.zMax,
          );
        },
        { gate: (p, n) => n[2] < -0.15 },
      ),
    );
  }
  if (o.sunroof) {
    const s = o.sunroof;
    R.push(
      region(
        "Glass",
        "top",
        { sd: rrectSD(0, (s.z0 + s.z1) / 2, s.hw, (s.z1 - s.z0) / 2, 0.06) },
        { minY: cfg.H - 0.15 },
      ),
    );
    R.push(
      region(
        "Trim_Black",
        "top",
        { sd: rrectSD(0, (s.z0 + s.z1) / 2, s.hw + 0.035, (s.z1 - s.z0) / 2 + 0.035, 0.08) },
        { minY: cfg.H - 0.15 },
      ),
    );
  }
  for (const g of o.glass ?? [])
    R.push(
      region("Glass", "side", { poly: g }, { minX: 0.45, gate: (p, n) => Math.abs(n[0]) > 0.25 }),
    );
  if (o.dlo)
    R.push(
      region(
        "Trim_Black",
        "side",
        { poly: o.dlo },
        { minX: 0.45, gate: (p, n) => Math.abs(n[0]) > 0.2 },
      ),
    );
  for (const c of o.chromeLines ?? [])
    R.push(region("Chrome", "side", { line: c.line, w: c.w }, { minX: 0.45 }));
  for (const c of o.chromePolys ?? [])
    R.push(region("Chrome", "side", { poly: c }, { minX: hw - 0.25 }));
  for (const l of o.doorLines ?? [])
    R.push(
      region(
        "Trim_Black",
        "side",
        { line: l, w: 0.0022 },
        { minX: hw - 0.2, gate: (p, n) => Math.abs(n[0]) > 0.35 },
      ),
    );
  for (const h of o.handles ?? [])
    R.push(
      region(
        h.mat ?? "Chrome",
        "side",
        { sd: rrectSD(h.z, h.y, h.hl, h.hh, h.hh * 0.95) },
        { minX: hw - 0.2 },
      ),
    );
  for (const fl of o.flaps ?? [])
    R.push(
      region(
        "Trim_Black",
        "side",
        { ring: rrectSD(...fl.r), w: 0.0022 },
        { minX: hw - 0.2, sideSign: fl.side },
      ),
    );
  if (o.archBand)
    R.push(
      region3("Trim_Black", (p) => {
        let d = Infinity;
        for (const az of [cfg.zF, cfg.zR])
          d = Math.min(
            d,
            Math.hypot(p[1] - (cfg.R + cfg.archLift), p[2] - az) - (cfg.archR + o.archBand),
          );
        return Math.abs(p[0]) > 0.5 ? d : NaN;
      }),
    );
  if (o.rocker) R.push(region("Trim_Black", "side", { poly: o.rocker }, { minX: hw - 0.3 }));
  return R;
}

/** Vùng mặt trước theo mô tả gọn (toạ độ nhìn từ trước: u = |x|, v = y) */
function frontRegions(f) {
  const R = [];
  const z = f.minZ;
  const g = { minZ: z, gate: (p, n) => n[2] > -0.6 };
  if (f.vbar)
    R.push(
      region(
        "Light_Front",
        "front",
        { line: f.vbar, w: f.vbarW ?? 0.008 },
        { minZ: z, gate: (p, n) => n[2] > 0.0 },
      ),
    );
  for (const d of f.drl ?? [])
    R.push(
      region(
        "Light_Front",
        "front",
        { sd: rrectSD(...d) },
        { minZ: z - 0.1, gate: (p, n) => n[2] > -0.4 },
      ),
    );
  for (const l of f.leds ?? [])
    R.push(region("Light_Front", "front", { line: l, w: f.ledW ?? 0.006 }, g));
  for (const c of f.dots ?? [])
    R.push(
      region("Light_Front", "front", { sd: (u, v) => Math.hypot(u - c[0], v - c[1]) - c[2] }, g),
    );
  for (const h of f.housings ?? []) R.push(region("Trim_Black", "front", { poly: h }, g));
  for (const h of f.ovals ?? [])
    R.push(
      region(
        "Trim_Black",
        "front",
        {
          sd: (u, v) =>
            Math.hypot((u - h[0]) / h[2], (v - h[1]) / h[3]) * Math.min(h[2], h[3]) -
            Math.min(h[2], h[3]),
        },
        g,
      ),
    );
  for (const c of f.chrome ?? [])
    R.push(region("Chrome", "front", { line: c, w: 0.006 }, { minZ: z }));
  for (const b of f.black ?? [])
    R.push(region("Trim_Black", "front", { poly: b }, { minZ: z, gate: (p, n) => n[2] > -0.3 }));
  if (f.lowerY)
    R.push(region("Trim_Black", "front", { sd: (u, v) => v - f.lowerY }, { minZ: z - 0.3 }));
  return R;
}
function rearRegions(r) {
  const R = [];
  const z = r.maxZ;
  if (r.bar)
    R.push(
      region(
        "Light_Rear",
        "rear",
        { line: r.bar, w: r.barW ?? 0.012 },
        { maxZ: z, gate: (p, n) => n[2] < 0.2 },
      ),
    );
  for (const c of r.corners ?? [])
    R.push(
      region(
        "Light_Rear",
        "rear",
        { sd: rrectSD(...c) },
        { maxZ: z + 0.15, gate: (p, n) => n[2] < (r.cornerWrap ?? -0.15) },
      ),
    );
  for (const c of r.chrome ?? [])
    R.push(region("Chrome", "rear", { sd: rrectSD(...c) }, { maxZ: z, gate: (p, n) => n[2] < 0 }));
  for (const b of r.black ?? [])
    R.push(region("Trim_Black", "rear", { poly: b }, { maxZ: z, gate: (p, n) => n[2] < 0.1 }));
  for (const l of r.lines ?? [])
    R.push(
      region(
        "Trim_Black",
        "rear",
        { line: l, w: 0.0025 },
        { maxZ: z, gate: (p, n) => n[2] < -0.3 },
      ),
    );
  if (r.lowerY)
    R.push(region("Trim_Black", "rear", { sd: (u, v) => v - r.lowerY }, { maxZ: z + 0.3 }));
  return R;
}
/** Xe dựng từ mô tả gọn: điền giá trị mặc định rồi ghép vùng trước/sau/hông */
function makeCar(o) {
  const hw = o.W / 2;
  const cfg = {
    tuck: 0.06,
    lean: 0.05,
    waist: 0.006,
    shoulderBlend: 0.1,
    tumble: 0.45,
    kShoulder: 0.07,
    kFillet: 0.035,
    kTop: 0.05,
    kPlan: 0.07,
    rf: 0.55,
    rfTop: 0.2,
    rr: 0.45,
    rrTop: 0.15,
    bowF: 0.15,
    bowFTop: 0.08,
    bowR: 0.1,
    bowRTop: 0.05,
    archLift: 0.012,
    endBlur: 0.05,
    ...o,
  };
  cfg.R = o.wheel.R;
  cfg.archR ??= o.wheel.R + 0.042;
  cfg.xWell ??= o.trackHalf - o.wheel.width / 2 - 0.06;
  cfg.crown ??= [
    [-3, o.roofCrown ?? 0.1],
    [o.cowlZ - 0.4, o.roofCrown ?? 0.1],
    [o.cowlZ + 0.1, 0.06],
    [3, 0.05],
  ];
  cfg.regions = (c, f) => [
    ...frontRegions({ minZ: o.L / 2 - (o.frontDepth ?? 0.45), ...o.front }),
    ...rearRegions({ maxZ: -o.L / 2 + (o.rearDepth ?? 0.45), ...o.rear }),
    ...(o.extraRegions ? o.extraRegions(c, f) : []),
    ...commonRegions(c, f, o.side),
  ];
  void hw;
  return cfg;
}

const VF8_LAMP = [
  [0.5, 0.7],
  [0.62, 0.805],
  [0.94, 0.815],
  [0.96, 0.68],
  [0.7, 0.66],
];
const VF8_GRILLE = [
  [-0.2, 0.33],
  [0.48, 0.33],
  [0.6, 0.5],
  [0.5, 0.56],
  [-0.2, 0.56],
];

const CARS = {
  "vf-8": () => {
    const cfg = {
      slug: "vf-8",
      L: 4.75,
      W: 1.934,
      H: 1.667,
      profile: prof("vf-8"),
      zF: 1.513,
      zR: -1.437,
      R: 0.364,
      trackHalf: 0.822,
      sillY: 0.19,
      tuck: 0.07,
      lean: 0.06,
      shoulderBlend: 0.12,
      waist: 0.008,
      hip: (y, z) =>
        0.012 *
        Math.exp(-(((z + 1.35) / 0.55) ** 2)) *
        sstep(0.45, 0.8, y) *
        (1 - sstep(1.05, 1.2, y)),
      step: 0.1,
      tumble: 0.45,
      kShoulder: 0.07,
      kFillet: 0.035,
      kTop: 0.05,
      kPlan: 0.07,
      rf: 0.6,
      rfTop: 0.25,
      rr: 0.5,
      rrTop: 0.2,
      bowF: 0.16,
      bowFTop: 0.1,
      bowR: 0.1,
      bowRTop: 0.06,
      cowlZ: 1.02,
      belt: [
        [-2.4, 1.24],
        [-1.45, 1.235],
        [-1.0, 1.185],
        [0, 1.165],
        [0.7, 1.155],
        [1.2, 1.15],
      ],
      greenW: [
        [-2.4, 0.78],
        [-1.9, 0.81],
        [-1.2, 0.85],
        [0.2, 0.86],
        [0.9, 0.85],
        [1.3, 0.84],
      ],
      crown: [
        [-2.4, 0.11],
        [0.6, 0.11],
        [1.1, 0.06],
        [2.4, 0.05],
      ],
      archR: 0.405,
      archLift: 0.012,
      xWell: 0.55,
      wheel: {
        R: 0.364,
        width: 0.245,
        rim: 0.254,
        spokes: 5,
        style: "twin",
        spokeHub: 0.03,
        spokeOut: 0.042,
        pairGap: 0.42,
        twist: 0.12,
        dish: 0.03,
      },
      mirror: { base: [0.66, 1.17], len: 0.2, h: 0.115, d: 0.13 },
      logos: [
        { y: 0.9, w: 0.16, h: 0.09, hot: "vLight" },
        { y: 1.02, w: 0.15, h: 0.085, rear: true },
      ],
      hotspots: {
        vLight: [0, 0.9],
        headlight: [0.78, 0.9],
        taillight: [0.7, 1.07],
        sunroof: -0.45,
      },
      roofFromY: 1.5,
      recesses: [
        { z: 1.9, sd: (u, v) => polySD(VF8_GRILLE, u, v), depth: 0.02 },
        { z: -2.0, rear: true, sd: rrectSD(0, 0.66, 0.27, 0.085, 0.02), depth: 0.012 },
      ],
      endBlur: 0.05,
      regions: (cfg, f) => {
        const R = [];
        // --- mặt trước
        const g = { minZ: 1.9, gate: (p, n) => n[2] > -0.6 };
        R.push(
          region(
            "Light_Front",
            "front",
            {
              line: [
                [0.04, 0.885],
                [0.62, 0.925],
                [0.86, 0.93],
              ],
              w: 0.009,
            },
            { minZ: 1.9, gate: (p, n) => n[2] > 0.05 },
          ),
          region(
            "Light_Front",
            "front",
            { sd: rrectSD(0.82, 0.928, 0.1, 0.016, 0.012) },
            { minZ: 1.8, gate: (p, n) => n[2] > -0.3 },
          ),
          region(
            "Light_Front",
            "front",
            {
              line: [
                [0.56, 0.735],
                [0.66, 0.783],
                [0.9, 0.788],
              ],
              w: 0.006,
            },
            g,
          ),
          region(
            "Light_Front",
            "front",
            {
              sd: (u, v) =>
                Math.min(Math.hypot(u - 0.72, v - 0.72), Math.hypot(u - 0.83, v - 0.722)) - 0.02,
            },
            g,
          ),
          region("Trim_Black", "front", { poly: VF8_LAMP }, g),
          region(
            "Chrome",
            "front",
            {
              line: [
                [0, 0.57],
                [0.5, 0.57],
                [0.61, 0.505],
              ],
              w: 0.006,
            },
            { minZ: 1.9 },
          ),
          region("Trim_Black", "front", { poly: VF8_GRILLE }, { minZ: 1.9 }),
          region(
            "Trim_Black",
            "front",
            { sd: rrectSD(0.78, 0.45, 0.045, 0.09, 0.02) },
            { minZ: 1.9, gate: (p, n) => n[2] > 0 },
          ),
          region(
            "Chrome",
            "front",
            {
              line: [
                [0, 0.3],
                [0.62, 0.3],
                [0.88, 0.34],
              ],
              w: 0.011,
            },
            { minZ: 1.95, gate: (p, n) => n[2] > -0.2 },
          ),
          region("Trim_Black", "front", { sd: (u, v) => v - 0.29 }, { minZ: 1.6 }),
        );
        // --- mặt sau
        R.push(
          region(
            "Light_Rear",
            "rear",
            {
              line: [
                [0, 1.075],
                [0.55, 1.08],
                [0.9, 1.07],
              ],
              w: 0.012,
            },
            { maxZ: -1.95, gate: (p, n) => n[2] < 0.2 },
          ),
          region(
            "Light_Rear",
            "rear",
            { sd: rrectSD(0.86, 1.07, 0.1, 0.03, 0.02) },
            { maxZ: -1.8, gate: (p, n) => n[2] < 0.4 },
          ),
          region(
            "Chrome",
            "rear",
            { sd: rrectSD(0.72, 0.465, 0.17, 0.016, 0.014) },
            { maxZ: -1.9, gate: (p, n) => n[2] < 0 },
          ),
          region(
            "Light_Rear",
            "rear",
            { sd: rrectSD(0.86, 0.4, 0.05, 0.012, 0.01) },
            { maxZ: -1.9, gate: (p, n) => n[2] < 0 },
          ),
          region("Trim_Black", "rear", { sd: (u, v) => v - 0.48 }, { maxZ: -1.6 }),
        );
        R.push(
          ...commonRegions(cfg, f, {
            windshield: { pillar: 0.075, zLow: 1.1, zHigh: 0.33, yMin: 1.12 },
            rearGlass: { pillar: 0.09, yLow: 1.25, yHigh: 1.53, zMax: -1.75 },
            sunroof: { z0: -1.05, z1: 0.2, hw: 0.5 },
            glass: [
              [
                [0.6, 1.175],
                [0.43, 1.45],
                [0.3, 1.488],
                [-0.165, 1.505],
                [-0.165, 1.175],
              ],
              [
                [-0.3, 1.18],
                [-0.3, 1.502],
                [-0.8, 1.487],
                [-1.06, 1.462],
                [-1.06, 1.195],
              ],
              [
                [-1.13, 1.2],
                [-1.13, 1.445],
                [-1.26, 1.418],
                [-1.44, 1.3],
                [-1.4, 1.245],
              ],
            ],
            dlo: [
              [1.0, 1.152],
              [0.37, 1.515],
              [0.0, 1.548],
              [-0.5, 1.535],
              [-1.0, 1.5],
              [-1.26, 1.455],
              [-1.5, 1.29],
              [-1.42, 1.232],
              [-1.0, 1.183],
              [0, 1.163],
              [0.62, 1.155],
            ],
            chromeLines: [
              {
                line: [
                  [1.01, 1.143],
                  [0.37, 1.527],
                  [0.0, 1.561],
                  [-0.5, 1.548],
                  [-1.0, 1.513],
                  [-1.27, 1.467],
                  [-1.52, 1.29],
                ],
                w: 0.0055,
              },
            ],
            chromePolys: [
              [
                [0.91, 0.345],
                [0.85, 0.37],
                [-0.7, 0.405],
                [-0.745, 0.395],
                [-0.7, 0.372],
                [0.85, 0.34],
              ],
            ],
            doorLines: [
              [
                [0.985, 1.15],
                [0.95, 0.9],
                [0.935, 0.6],
                [0.915, 0.36],
              ],
              [
                [-0.17, 1.165],
                [-0.155, 0.37],
              ],
              [
                [-1.06, 1.19],
                [-1.3, 1.17],
                [-1.37, 1.0],
                [-1.31, 0.84],
              ],
              [
                [0.915, 0.35],
                [-1.0, 0.36],
              ],
            ],
            handles: [
              { z: 0.0, y: 0.975, hl: 0.11, hh: 0.016 },
              { z: -1.16, y: 0.99, hl: 0.11, hh: 0.016 },
            ],
            flaps: [{ r: [1.19, 0.95, 0.12, 0.07, 0.03], side: 1 }],
            archBand: 0.06,
            rocker: [
              [2.0, 0.1],
              [2.0, 0.33],
              [1.0, 0.33],
              [-1.0, 0.345],
              [-2.0, 0.37],
              [-2.0, 0.1],
            ],
          }),
        );
        return R;
      },
    };
    return cfg;
  },
  "vf-7": () =>
    makeCar({
      slug: "vf-7",
      L: 4.545,
      W: 1.89,
      H: 1.636,
      profile: prof("vf-7"),
      zF: 1.473,
      zR: -1.367,
      trackHalf: 0.8,
      sillY: 0.21,
      tumble: 0.5,
      lean: 0.06,
      cowlZ: 1.12,
      rf: 0.6,
      rfTop: 0.25,
      bowF: 0.18,
      belt: [
        [-2.3, 1.25],
        [-1.45, 1.22],
        [-1.0, 1.205],
        [0, 1.17],
        [0.8, 1.13],
        [1.3, 1.12],
      ],
      greenW: [
        [-2.3, 0.72],
        [-1.9, 0.76],
        [-1.2, 0.83],
        [0.2, 0.845],
        [0.9, 0.835],
        [1.3, 0.83],
      ],
      wheel: {
        R: 0.365,
        width: 0.235,
        rim: 0.254,
        spokes: 5,
        style: "twin",
        spokeHub: 0.03,
        spokeOut: 0.04,
        pairGap: 0.3,
        twist: -0.22,
        dish: 0.03,
      },
      mirror: { base: [0.62, 1.15], len: 0.2, h: 0.11, d: 0.13 },
      logos: [
        { y: 0.86, w: 0.15, h: 0.085, hot: "vLight" },
        { y: 1.12, w: 0.14, h: 0.08, rear: true },
      ],
      hotspots: {
        vLight: [0, 0.86],
        headlight: [0.74, 0.66],
        taillight: [0.7, 1.07],
        sunroof: -0.5,
      },
      roofFromY: 1.45,
      recesses: [
        {
          z: 1.8,
          sd: (u, v) =>
            polySD(
              [
                [-0.2, 0.31],
                [0.5, 0.31],
                [0.6, 0.47],
                [-0.2, 0.49],
              ],
              u,
              v,
            ),
          depth: 0.02,
        },
      ],
      front: {
        vbar: [
          [0.03, 0.845],
          [0.5, 0.862],
          [0.86, 0.87],
        ],
        vbarW: 0.006,
        drl: [[0.86, 0.868, 0.07, 0.012, 0.01]],
        housings: [
          [
            [0.6, 0.56],
            [0.62, 0.76],
            [0.9, 0.78],
            [0.92, 0.56],
          ],
        ],
        leds: [
          [
            [0.66, 0.58],
            [0.68, 0.74],
          ],
          [
            [0.85, 0.6],
            [0.86, 0.74],
          ],
        ],
        dots: [[0.76, 0.69, 0.022]],
        black: [
          [
            [-0.2, 0.31],
            [0.5, 0.31],
            [0.6, 0.47],
            [-0.2, 0.49],
          ],
        ],
        lowerY: 0.29,
      },
      rear: {
        bar: [
          [0, 1.07],
          [0.6, 1.075],
          [0.9, 1.07],
        ],
        barW: 0.01,
        corners: [[0.86, 1.07, 0.09, 0.02, 0.015]],
        chrome: [[0.65, 0.43, 0.2, 0.012, 0.01]],
        lowerY: 0.46,
      },
      side: {
        windshield: { pillar: 0.075, zLow: 1.1, zHigh: 0.2, yMin: 1.1 },
        rearGlass: { pillar: 0.09, yLow: 1.17, yHigh: 1.42, zMax: -1.85 },
        sunroof: { z0: -1.0, z1: 0.1, hw: 0.48 },
        glass: [
          [
            [0.62, 1.15],
            [0.3, 1.46],
            [-0.1, 1.485],
            [-0.12, 1.17],
          ],
          [
            [-0.3, 1.18],
            [-0.3, 1.485],
            [-1.0, 1.46],
            [-1.05, 1.2],
          ],
          [
            [-1.12, 1.21],
            [-1.12, 1.43],
            [-1.28, 1.38],
            [-1.44, 1.24],
          ],
        ],
        dlo: [
          [1.0, 1.13],
          [0.25, 1.5],
          [-0.2, 1.52],
          [-1.02, 1.48],
          [-1.3, 1.4],
          [-1.5, 1.25],
          [-1.42, 1.21],
          [-1.0, 1.2],
          [0, 1.17],
          [0.8, 1.13],
        ],
        doorLines: [
          [
            [1.0, 1.13],
            [0.98, 0.8],
            [0.97, 0.42],
          ],
          [
            [-0.16, 1.17],
            [-0.15, 0.42],
          ],
          [
            [-1.06, 1.2],
            [-1.19, 1.15],
            [-1.22, 0.95],
            [-1.17, 0.8],
          ],
        ],
        handles: [
          { z: 0.05, y: 0.96, hl: 0.1, hh: 0.014, mat: "Trim_Black" },
          { z: -0.98, y: 0.99, hl: 0.1, hh: 0.014, mat: "Trim_Black" },
        ],
        archBand: 0.07,
        rocker: [
          [2.1, 0.1],
          [2.1, 0.38],
          [1.0, 0.38],
          [-1.0, 0.4],
          [-2.1, 0.42],
          [-2.1, 0.1],
        ],
      },
    }),
  "vf-6": () =>
    makeCar({
      slug: "vf-6",
      L: 4.238,
      W: 1.82,
      H: 1.594,
      profile: prof("vf-6"),
      zF: 1.325,
      zR: -1.405,
      trackHalf: 0.77,
      sillY: 0.19,
      tumble: 0.45,
      cowlZ: 1.04,
      belt: [
        [-2.2, 1.2],
        [-1.2, 1.19],
        [-0.98, 1.18],
        [0, 1.14],
        [0.76, 1.1],
        [1.2, 1.1],
      ],
      greenW: [
        [-2.2, 0.7],
        [-1.7, 0.74],
        [-1.1, 0.8],
        [0.2, 0.815],
        [0.9, 0.805],
        [1.3, 0.8],
      ],
      wheel: {
        R: 0.355,
        width: 0.225,
        rim: 0.2415,
        spokes: 10,
        spokeHub: 0.028,
        spokeOut: 0.03,
        twist: 0.25,
        dish: 0.035,
      },
      mirror: { base: [0.6, 1.13], len: 0.19, h: 0.105, d: 0.12 },
      logos: [
        { y: 0.865, w: 0.14, h: 0.08, hot: "vLight" },
        { y: 1.03, w: 0.13, h: 0.075, rear: true },
      ],
      hotspots: { vLight: [0, 0.865], headlight: [0.72, 0.6], taillight: [0.7, 1.1] },
      roofFromY: 1.44,
      recesses: [
        {
          z: 1.7,
          sd: (u, v) =>
            polySD(
              [
                [-0.2, 0.3],
                [0.45, 0.3],
                [0.55, 0.46],
                [-0.2, 0.48],
              ],
              u,
              v,
            ),
          depth: 0.02,
        },
      ],
      front: {
        vbar: [
          [0.03, 0.86],
          [0.55, 0.875],
          [0.8, 0.875],
        ],
        vbarW: 0.006,
        drl: [[0.79, 0.874, 0.08, 0.012, 0.01]],
        housings: [
          [
            [0.6, 0.48],
            [0.62, 0.7],
            [0.86, 0.72],
            [0.88, 0.48],
          ],
        ],
        leds: [
          [
            [0.65, 0.5],
            [0.66, 0.68],
            [0.84, 0.69],
          ],
        ],
        dots: [[0.76, 0.6, 0.022]],
        black: [
          [
            [-0.2, 0.3],
            [0.45, 0.3],
            [0.55, 0.46],
            [-0.2, 0.48],
          ],
        ],
        lowerY: 0.28,
      },
      rear: {
        bar: [
          [0, 1.1],
          [0.6, 1.105],
          [0.84, 1.1],
        ],
        corners: [[0.8, 1.1, 0.09, 0.025, 0.015]],
        lowerY: 0.45,
      },
      side: {
        windshield: { pillar: 0.07, zLow: 1.02, zHigh: 0.1, yMin: 1.07 },
        rearGlass: { pillar: 0.085, yLow: 1.2, yHigh: 1.43, zMax: -1.6 },
        glass: [
          [
            [0.62, 1.13],
            [0.17, 1.445],
            [-0.22, 1.46],
            [-0.23, 1.13],
          ],
          [
            [-0.36, 1.15],
            [-0.36, 1.455],
            [-0.99, 1.44],
            [-0.99, 1.18],
          ],
          [
            [-1.03, 1.19],
            [-1.03, 1.42],
            [-1.18, 1.27],
          ],
        ],
        dlo: [
          [0.8, 1.1],
          [0.27, 1.49],
          [-0.3, 1.5],
          [-1.01, 1.466],
          [-1.24, 1.25],
          [-0.98, 1.18],
          [0, 1.14],
          [0.76, 1.1],
        ],
        chromeLines: [
          {
            line: [
              [0.82, 1.095],
              [0.27, 1.505],
              [-0.3, 1.515],
              [-1.01, 1.48],
              [-1.26, 1.24],
            ],
            w: 0.005,
          },
        ],
        chromePolys: [
          [
            [0.82, 0.345],
            [0.8, 0.362],
            [-1.0, 0.372],
            [-1.02, 0.357],
          ],
        ],
        doorLines: [
          [
            [0.83, 1.1],
            [0.82, 0.7],
            [0.8, 0.4],
          ],
          [
            [-0.27, 1.14],
            [-0.26, 0.42],
          ],
          [
            [-0.99, 1.18],
            [-1.27, 1.15],
            [-1.3, 1.0],
            [-1.22, 0.85],
          ],
        ],
        handles: [
          { z: -0.09, y: 0.96, hl: 0.1, hh: 0.015 },
          { z: -1.09, y: 1.0, hl: 0.1, hh: 0.015 },
        ],
        flaps: [{ r: [1.01, 0.89, 0.12, 0.08, 0.03], side: 1 }],
        archBand: 0.065,
        rocker: [
          [2, 0.1],
          [2, 0.4],
          [0.8, 0.4],
          [-0.3, 0.46],
          [-1.0, 0.46],
          [-2, 0.45],
          [-2, 0.1],
        ],
      },
    }),
  "vf-5": () =>
    makeCar({
      slug: "vf-5",
      L: 3.967,
      W: 1.723,
      H: 1.579,
      profile: prof("vf-5"),
      zF: 1.186,
      zR: -1.328,
      trackHalf: 0.73,
      sillY: 0.2,
      tumble: 0.4,
      cowlZ: 0.98,
      rf: 0.5,
      rr: 0.4,
      belt: [
        [-2.0, 1.1],
        [-0.95, 1.07],
        [0, 1.045],
        [0.7, 1.02],
        [1.2, 1.02],
      ],
      greenW: [
        [-2.0, 0.68],
        [-1.5, 0.72],
        [-1.0, 0.76],
        [0.2, 0.775],
        [0.9, 0.77],
        [1.3, 0.765],
      ],
      wheel: {
        R: 0.334,
        width: 0.215,
        rim: 0.216,
        spokes: 5,
        style: "twin",
        spokeHub: 0.03,
        spokeOut: 0.036,
        pairGap: 0.34,
        twist: 0.1,
        dish: 0.03,
      },
      mirror: { base: [0.6, 1.05], len: 0.18, h: 0.1, d: 0.12 },
      logos: [
        { y: 0.79, w: 0.13, h: 0.075, hot: "vLight" },
        { y: 0.98, w: 0.12, h: 0.07, rear: true },
      ],
      hotspots: { vLight: [0, 0.79], headlight: [0.66, 0.63], taillight: [0.72, 1.03] },
      roofFromY: 1.39,
      recesses: [
        {
          z: 1.6,
          sd: (u, v) =>
            polySD(
              [
                [-0.2, 0.3],
                [0.42, 0.3],
                [0.5, 0.45],
                [-0.2, 0.47],
              ],
              u,
              v,
            ),
          depth: 0.02,
        },
      ],
      front: {
        vbar: [
          [0.03, 0.78],
          [0.5, 0.805],
          [0.74, 0.815],
        ],
        vbarW: 0.007,
        drl: [[0.74, 0.815, 0.08, 0.014, 0.012]],
        housings: [
          [
            [0.55, 0.56],
            [0.58, 0.72],
            [0.8, 0.73],
            [0.82, 0.56],
          ],
        ],
        leds: [
          [
            [0.6, 0.6],
            [0.62, 0.7],
            [0.78, 0.7],
          ],
        ],
        dots: [[0.7, 0.62, 0.02]],
        black: [
          [
            [-0.2, 0.3],
            [0.42, 0.3],
            [0.5, 0.45],
            [-0.2, 0.47],
          ],
        ],
        lowerY: 0.29,
      },
      rear: {
        corners: [[0.72, 1.035, 0.12, 0.025, 0.02]],
        black: [
          [
            [-0.1, 1.0],
            [0.6, 1.005],
            [0.6, 1.06],
            [-0.1, 1.06],
          ],
        ],
        lowerY: 0.44,
      },
      extraRegions: () => [
        region(
          "Light_Rear",
          "rear",
          { sd: rrectSD(0.78, 0.65, 0.05, 0.015, 0.01) },
          { maxZ: -1.6, gate: (p, n) => n[2] < 0.3 },
        ),
      ],
      side: {
        windshield: { pillar: 0.07, zLow: 0.96, zHigh: 0.18, yMin: 1.0 },
        rearGlass: { pillar: 0.08, yLow: 1.17, yHigh: 1.42, zMax: -1.4 },
        glass: [
          [
            [0.56, 1.06],
            [0.3, 1.38],
            [-0.2, 1.4],
            [-0.21, 1.05],
          ],
          [
            [-0.34, 1.06],
            [-0.34, 1.4],
            [-0.92, 1.385],
            [-0.95, 1.1],
          ],
        ],
        dlo: [
          [0.78, 1.06],
          [0.29, 1.41],
          [-0.24, 1.43],
          [-0.97, 1.41],
          [-1.03, 1.21],
          [-0.93, 1.07],
          [0.7, 1.02],
        ],
        doorLines: [
          [
            [0.78, 1.06],
            [0.77, 0.7],
            [0.75, 0.4],
          ],
          [
            [-0.26, 1.05],
            [-0.25, 0.4],
          ],
          [
            [-0.97, 1.1],
            [-1.2, 1.08],
            [-1.24, 0.92],
            [-1.17, 0.75],
          ],
        ],
        handles: [
          { z: -0.05, y: 0.9, hl: 0.1, hh: 0.015 },
          { z: -1.07, y: 0.93, hl: 0.1, hh: 0.015 },
        ],
        archBand: 0.065,
        rocker: [
          [2, 0.1],
          [2, 0.38],
          [0.7, 0.38],
          [-0.9, 0.4],
          [-2, 0.4],
          [-2, 0.1],
        ],
      },
    }),
  "vf-mpv-7": () =>
    makeCar({
      slug: "vf-mpv-7",
      L: 4.74,
      W: 1.872,
      H: 1.728,
      profile: prof("vf-mpv-7"),
      zF: 1.487,
      zR: -1.353,
      trackHalf: 0.8,
      sillY: 0.19,
      tumble: 0.33,
      cowlZ: 1.2,
      rf: 0.55,
      rr: 0.4,
      belt: [
        [-2.4, 1.3],
        [-1.7, 1.29],
        [-1.0, 1.24],
        [0, 1.2],
        [0.9, 1.16],
        [1.3, 1.15],
      ],
      greenW: [
        [-2.4, 0.78],
        [-2.0, 0.81],
        [-1.2, 0.86],
        [0.2, 0.87],
        [0.9, 0.86],
        [1.3, 0.855],
      ],
      wheel: {
        R: 0.365,
        width: 0.235,
        rim: 0.229,
        spokes: 5,
        spokeHub: 0.05,
        spokeOut: 0.09,
        twist: 0.55,
        dish: 0.025,
      },
      mirror: { base: [0.75, 1.17], len: 0.2, h: 0.115, d: 0.13 },
      logos: [
        { y: 0.92, w: 0.15, h: 0.085, hot: "vLight" },
        { y: 1.04, w: 0.14, h: 0.08, rear: true },
      ],
      hotspots: { vLight: [0, 0.92], headlight: [0.72, 0.68], taillight: [0.7, 1.1] },
      roofFromY: 1.53,
      recesses: [
        {
          z: 1.95,
          sd: (u, v) =>
            polySD(
              [
                [-0.2, 0.32],
                [0.5, 0.32],
                [0.6, 0.52],
                [-0.2, 0.55],
              ],
              u,
              v,
            ),
          depth: 0.02,
        },
      ],
      front: {
        vbar: [
          [0.03, 0.905],
          [0.55, 0.925],
          [0.86, 0.93],
        ],
        vbarW: 0.006,
        drl: [[0.84, 0.93, 0.08, 0.012, 0.01]],
        housings: [
          [
            [0.58, 0.6],
            [0.6, 0.77],
            [0.88, 0.78],
            [0.9, 0.6],
          ],
        ],
        leds: [
          [
            [0.63, 0.63],
            [0.64, 0.75],
            [0.86, 0.755],
          ],
        ],
        dots: [[0.74, 0.67, 0.022]],
        black: [
          [
            [-0.2, 0.32],
            [0.5, 0.32],
            [0.6, 0.52],
            [-0.2, 0.55],
          ],
        ],
        lowerY: 0.3,
      },
      rear: {
        bar: [
          [0, 1.105],
          [0.6, 1.11],
          [0.88, 1.105],
        ],
        barW: 0.011,
        corners: [[0.84, 1.105, 0.09, 0.022, 0.015]],
        lowerY: 0.42,
      },
      side: {
        windshield: { pillar: 0.075, zLow: 1.18, zHigh: 0.2, yMin: 1.13 },
        rearGlass: { pillar: 0.09, yLow: 1.26, yHigh: 1.56, zMax: -2.0 },
        glass: [
          [
            [0.7, 1.2],
            [0.3, 1.535],
            [-0.12, 1.55],
            [-0.13, 1.2],
          ],
          [
            [-0.3, 1.21],
            [-0.3, 1.55],
            [-1.02, 1.55],
            [-1.02, 1.24],
          ],
          [
            [-1.27, 1.26],
            [-1.27, 1.55],
            [-1.62, 1.54],
            [-1.71, 1.38],
            [-1.66, 1.31],
          ],
        ],
        dlo: [
          [0.99, 1.15],
          [0.35, 1.565],
          [-0.12, 1.58],
          [-1.64, 1.565],
          [-1.75, 1.39],
          [-1.68, 1.3],
          [-1.0, 1.24],
          [0, 1.2],
          [0.8, 1.16],
        ],
        doorLines: [
          [
            [1.03, 1.15],
            [1.0, 0.8],
            [0.98, 0.42],
          ],
          [
            [-0.16, 1.2],
            [-0.15, 0.42],
          ],
          [
            [-1.02, 1.24],
            [-1.1, 1.2],
            [-1.06, 0.9],
            [-0.99, 0.75],
          ],
        ],
        handles: [
          { z: 0.05, y: 1.04, hl: 0.1, hh: 0.015 },
          { z: -1.06, y: 1.06, hl: 0.1, hh: 0.015 },
        ],
        archBand: 0.05,
        rocker: [
          [2.4, 0.1],
          [2.4, 0.36],
          [1, 0.36],
          [-1.0, 0.37],
          [-2.4, 0.4],
          [-2.4, 0.1],
        ],
      },
    }),
  "vf-2": () =>
    makeCar({
      slug: "vf-2",
      L: 3.09,
      W: 1.496,
      H: 1.625,
      profile: prof("vf-2"),
      zF: 1.099,
      zR: -0.966,
      trackHalf: 0.64,
      sillY: 0.2,
      tuck: 0.04,
      lean: 0.04,
      tumble: 0.18,
      roofCrown: 0.14,
      cowlZ: 0.9,
      rf: 0.45,
      rfTop: 0.15,
      rr: 0.3,
      rrTop: 0.1,
      bowF: 0.12,
      bowR: 0.06,
      belt: [
        [-1.6, 1.1],
        [1.6, 1.09],
      ],
      greenW: [
        [-1.6, 0.66],
        [-1.2, 0.69],
        [0, 0.7],
        [1.0, 0.69],
      ],
      wheel: { R: 0.27, width: 0.155, rim: 0.165, spokes: 0, steel: true, hubR: 0.06, dish: 0.025 },
      mirror: { base: [0.6, 1.1], len: 0.15, h: 0.09, d: 0.1, blackCap: true },
      logos: [
        { y: 0.8, w: 0.11, h: 0.065, hot: "vLight" },
        { y: 0.82, w: 0.1, h: 0.06, rear: true },
      ],
      hotspots: { vLight: [0, 0.8], headlight: [0.56, 0.83], taillight: [0.64, 1.0] },
      roofFromY: 1.48,
      front: {
        ovals: [[0.56, 0.84, 0.1, 0.065]],
        dots: [[0.56, 0.84, 0.035]],
        leds: [
          [
            [0.47, 0.8],
            [0.64, 0.8],
          ],
        ],
        black: [
          [
            [-0.2, 0.36],
            [0.4, 0.36],
            [0.45, 0.48],
            [-0.2, 0.48],
          ],
        ],
        lowerY: 0.38,
      },
      rear: {
        corners: [[0.64, 1.0, 0.05, 0.1, 0.03]],
        lowerY: 0.42,
      },
      side: {
        windshield: { pillar: 0.06, zLow: 0.93, zHigh: 0.1, yMin: 1.06 },
        rearGlass: { pillar: 0.08, yLow: 1.12, yHigh: 1.45, zMax: -1.25 },
        glass: [
          [
            [0.62, 1.11],
            [0.3, 1.48],
            [-0.36, 1.49],
            [-0.36, 1.11],
          ],
          [
            [-0.53, 1.16],
            [-0.53, 1.48],
            [-1.0, 1.48],
            [-1.1, 1.4],
            [-1.1, 1.2],
            [-1.0, 1.16],
          ],
        ],
        dlo: [
          [0.72, 1.09],
          [0.29, 1.51],
          [-0.38, 1.51],
          [-0.38, 1.09],
        ],
        doorLines: [
          [
            [0.72, 1.09],
            [0.71, 0.7],
            [0.69, 0.36],
          ],
          [
            [-0.52, 1.52],
            [-0.52, 0.36],
          ],
        ],
        handles: [{ z: -0.375, y: 0.915, hl: 0.085, hh: 0.016, mat: "Trim_Black" }],
        archBand: 0.04,
        rocker: [
          [1.6, 0.1],
          [1.6, 0.36],
          [-1.6, 0.36],
          [-1.6, 0.1],
        ],
      },
      extraRegions: () => [
        region(
          "Trim_Black",
          "side",
          {
            poly: [
              [-0.51, 1.14],
              [-0.51, 1.51],
              [-1.02, 1.51],
              [-1.13, 1.41],
              [-1.13, 1.18],
              [-1.02, 1.13],
            ],
          },
          { minX: 0.4, gate: (p, n) => Math.abs(n[0]) > 0.25 },
        ),
      ],
    }),
  "ec-van": () =>
    makeCar({
      slug: "ec-van",
      L: 3.96,
      W: 1.73,
      H: 1.95,
      profile: prof("ec-van"),
      zF: 1.381,
      zR: -1.219,
      trackHalf: 0.74,
      sillY: 0.22,
      tuck: 0.03,
      lean: 0.02,
      waist: 0,
      tumble: 0.06,
      shoulderBlend: 0.06,
      roofCrown: 0.06,
      cowlZ: 1.02,
      rf: 0.28,
      rfTop: 0.08,
      rr: 0.18,
      rrTop: 0.04,
      bowF: 0.06,
      bowFTop: 0.02,
      bowR: 0.03,
      bowRTop: 0,
      kTop: 0.08,
      belt: [
        [-2.0, 1.2],
        [2.0, 1.19],
      ],
      greenW: [
        [-2.0, 0.84],
        [0, 0.84],
        [0.9, 0.82],
        [1.2, 0.82],
      ],
      wheel: { R: 0.3, width: 0.185, rim: 0.19, spokes: 0, steel: true, hubR: 0.07, dish: 0.03 },
      mirror: { base: [0.78, 1.22], len: 0.13, h: 0.2, d: 0.1, lift: 0.1, blackCap: true },
      logos: [
        { y: 0.95, w: 0.13, h: 0.075, hot: "vLight" },
        { y: 1.15, w: 0.12, h: 0.07, rear: true },
      ],
      hotspots: { vLight: [0, 0.95], headlight: [0.72, 0.94], taillight: [0.8, 1.1] },
      roofFromY: 1.68,
      front: {
        housings: [
          [
            [0.58, 0.87],
            [0.58, 1.02],
            [0.84, 1.02],
            [0.85, 0.87],
          ],
        ],
        leds: [
          [
            [0.61, 0.99],
            [0.82, 0.99],
          ],
        ],
        dots: [
          [0.66, 0.93, 0.025],
          [0.76, 0.93, 0.025],
        ],
        black: [
          [
            [-0.2, 0.62],
            [0.45, 0.62],
            [0.45, 0.74],
            [-0.2, 0.74],
          ],
        ],
        lowerY: 0.6,
      },
      rear: {
        corners: [[0.8, 1.1, 0.045, 0.12, 0.03]],
        lines: [
          [
            [0, 0.47],
            [0, 1.85],
          ],
        ],
        lowerY: 0.45,
      },
      side: {
        windshield: { pillar: 0.07, zLow: 1.05, zHigh: 0.48, yMin: 1.2 },
        glass: [
          [
            [0.88, 1.23],
            [0.6, 1.64],
            [0.0, 1.65],
            [0.0, 1.23],
          ],
        ],
        dlo: [
          [1.01, 1.19],
          [0.63, 1.69],
          [-0.02, 1.69],
          [-0.02, 1.19],
        ],
        doorLines: [
          [
            [1.0, 1.19],
            [0.98, 0.9],
            [0.95, 0.35],
            [-0.11, 0.33],
            [-0.11, 1.7],
            [0.63, 1.71],
          ],
        ],
        handles: [{ z: 0.09, y: 1.02, hl: 0.12, hh: 0.016, mat: "Chrome" }],
        rocker: [
          [2.1, 0.1],
          [2.1, 0.27],
          [-2.1, 0.27],
          [-2.1, 0.1],
        ],
      },
      extraRegions: () => [
        region(
          "Trim_Black",
          "side",
          { ring: rrectSD(-0.77, 1.28, 0.72, 0.32, 0.08), w: 0.0025 },
          { minX: 0.6, gate: (p, n) => Math.abs(n[0]) > 0.5 },
        ),
      ],
    }),
  "vf-wild": () =>
    makeCar({
      slug: "vf-wild",
      L: 5.324,
      W: 1.997,
      H: 1.855,
      profile: prof("vf-wild"),
      zF: 1.766,
      zR: -1.383,
      trackHalf: 0.86,
      sillY: 0.27,
      tuck: 0.04,
      lean: 0.03,
      tumble: 0.28,
      roofCrown: 0.08,
      cowlZ: 1.35,
      rf: 0.38,
      rfTop: 0.12,
      rr: 0.16,
      rrTop: 0.04,
      bowF: 0.1,
      bowR: 0.03,
      bowRTop: 0,
      archR: 0.46,
      belt: [
        [-2.7, 1.38],
        [-1.0, 1.36],
        [-0.68, 1.33],
        [0, 1.32],
        [1.27, 1.3],
        [1.5, 1.3],
      ],
      greenW: [
        [-2.7, 0.9],
        [-0.8, 0.88],
        [0.2, 0.9],
        [1.2, 0.89],
      ],
      wheel: {
        R: 0.4,
        width: 0.265,
        rim: 0.254,
        spokes: 6,
        spokeHub: 0.06,
        spokeOut: 0.07,
        twist: 0.08,
        dish: 0.02,
      },
      mirror: { base: [1.0, 1.33], len: 0.22, h: 0.13, d: 0.14, blackCap: true },
      logos: [
        { y: 1.07, w: 0.17, h: 0.095, hot: "vLight" },
        { y: 1.12, w: 0.16, h: 0.09, rear: true },
      ],
      hotspots: { vLight: [0, 1.09], headlight: [0.85, 0.86], taillight: [0.7, 1.24] },
      roofFromY: 1.69,
      recesses: [
        {
          z: 2.2,
          sd: (u, v) =>
            polySD(
              [
                [-0.2, 0.62],
                [0.55, 0.62],
                [0.6, 0.95],
                [-0.2, 0.95],
              ],
              u,
              v,
            ),
          depth: 0.025,
        },
      ],
      extraSDF: (d, x, y, z) => {
        // thùng hàng hở phía sau
        const hw = 1.997 / 2 - 0.075;
        const box = Math.max(Math.abs(x) - hw, 0.88 - y, z + 1.07, -2.52 - z);
        return smax(d, -box, 0.012);
      },
      front: {
        vbar: [
          [0.03, 1.09],
          [0.6, 1.095],
          [0.95, 1.09],
        ],
        vbarW: 0.008,
        leds: [
          [
            [0.9, 0.74],
            [0.91, 0.98],
          ],
        ],
        housings: [
          [
            [0.84, 0.7],
            [0.84, 1.0],
            [0.97, 1.0],
            [0.98, 0.7],
          ],
        ],
        black: [
          [
            [-0.2, 0.62],
            [0.55, 0.62],
            [0.6, 0.95],
            [-0.2, 0.95],
          ],
        ],
        lowerY: 0.58,
      },
      rear: {
        bar: [
          [0, 1.25],
          [0.6, 1.255],
          [0.92, 1.25],
        ],
        barW: 0.012,
        corners: [[0.93, 1.1, 0.04, 0.15, 0.02]],
        lowerY: 0.72,
      },
      extraRegions: () => [
        region3("Trim_Black", (p) =>
          Math.max(
            Math.abs(p[0]) - (1.997 / 2 - 0.07),
            0.87 - p[1],
            p[2] + 1.06,
            -2.53 - p[2],
            p[1] - 1.37,
          ),
        ),
      ],
      side: {
        windshield: { pillar: 0.08, zLow: 1.33, zHigh: 0.48, yMin: 1.28 },
        rearGlass: { pillar: 0.12, yLow: 1.45, yHigh: 1.68, zMax: -0.75 },
        glass: [
          [
            [1.0, 1.34],
            [0.62, 1.7],
            [0.14, 1.705],
            [0.14, 1.34],
          ],
          [
            [-0.01, 1.34],
            [-0.01, 1.7],
            [-0.62, 1.68],
            [-0.65, 1.36],
          ],
        ],
        dlo: [
          [1.27, 1.3],
          [0.67, 1.76],
          [-0.64, 1.71],
          [-0.7, 1.49],
          [-0.68, 1.33],
          [0, 1.32],
          [1.2, 1.3],
        ],
        doorLines: [
          [
            [1.23, 1.3],
            [1.24, 0.9],
            [1.22, 0.45],
          ],
          [
            [0.14, 1.32],
            [0.15, 0.45],
          ],
          [
            [-0.68, 1.33],
            [-0.87, 1.0],
            [-0.87, 0.6],
            [-0.85, 0.45],
          ],
        ],
        handles: [
          { z: 0.3, y: 1.16, hl: 0.1, hh: 0.016, mat: "Trim_Black" },
          { z: -0.65, y: 1.17, hl: 0.1, hh: 0.016, mat: "Trim_Black" },
        ],
        archBand: 0.08,
        rocker: [
          [2.7, 0.1],
          [2.7, 0.45],
          [-2.7, 0.45],
          [-2.7, 0.1],
        ],
      },
    }),
};

// ---------------------------------------------------------------- chạy
async function main() {
  const only = process.argv.slice(2);
  mkdirSync(OUT_DIR, { recursive: true });
  for (const [slug, make] of Object.entries(CARS)) {
    if (only.length && !only.includes(slug)) continue;
    const cfg = make();
    console.log(`==> ${slug}`);
    const built = await buildCar(cfg);
    const file = path.join(OUT_DIR, `${slug}.glb`);
    const { tris, materials } = await writeGlb(cfg, built, file);
    console.log(
      `    -> ${path.relative(ROOT, file)} (${(statSync(file).size / 1048576).toFixed(2)} MB, ${tris} tam giác)`,
    );
    console.log(`    vật liệu: ${materials.join(", ")}`);
    console.log(`    roofFromY: ${cfg.roofFromY}`);
    console.log(`    hotspots: ${JSON.stringify(built.hotspots)}`);
  }
}

// ---------------------------------------------------------------- dáng hông
/**
 * Đường bao dáng hông (mm, [z, y, z, y, ...], đầu xe +z): tách từ ảnh xe nhìn ngang có nền trong suốt
 * trong public/images/vinfast/ (vinfast-*-home.webp), quy về mặt phẳng giữa xe theo chiều dài thật,
 * hiệu chỉnh phối cảnh bằng chiều dài cơ sở thật; phần dưới ngưỡng 0,12 m (bánh, bóng) bị cắt bỏ.
 */
// <profiles>
const PROFILES = {
  "vf-8": [
    -324, 1665, -556, 1667, -826, 1658, -1106, 1639, -1267, 1620, -1295, 1624, -1380, 1659, -1437,
    1662, -1447, 1656, -1444, 1612, -1461, 1601, -1862, 1550, -1870, 1536, -1859, 1499, -1862, 1457,
    -1876, 1419, -1889, 1403, -2186, 1228, -2285, 1176, -2306, 1157, -2316, 1139, -2314, 1122,
    -2297, 1107, -2290, 1092, -2324, 970, -2305, 872, -2312, 849, -2355, 779, -2343, 568, -2365,
    517, -2370, 489, -2343, 349, -2326, 323, -2290, 299, -2228, 275, -2167, 258, -1972, 218, -1963,
    222, -1958, 240, -1949, 248, -1901, 248, -1887, 232, -1851, 138, -1830, 124, 125, 124, 1916,
    124, 1931, 131, 1958, 184, 1972, 192, 1985, 187, 2006, 161, 2046, 142, 2052, 148, 2055, 180,
    2067, 192, 2152, 205, 2247, 237, 2369, 290, 2322, 345, 2350, 414, 2356, 512, 2334, 564, 2350,
    643, 2333, 681, 2317, 774, 2301, 825, 2278, 863, 2271, 896, 2247, 947, 2200, 984, 2148, 1014,
    2053, 1053, 1930, 1089, 1740, 1120, 1414, 1157, 1205, 1176, 1129, 1177, 717, 1421, 556, 1500,
    395, 1563, 258, 1604, 121, 1630, -130, 1658,
  ],
  "vf-7": [
    -116, 1634, -523, 1636, -804, 1627, -1112, 1609, -1339, 1589, -1353, 1589, -1430, 1620, -1493,
    1626, -1502, 1617, -1494, 1573, -1511, 1555, -1923, 1486, -1931, 1478, -1929, 1466, -1894, 1426,
    -1880, 1399, -1883, 1381, -1913, 1341, -1955, 1300, -2182, 1168, -2225, 1094, -2162, 826, -2152,
    750, -2165, 723, -2209, 700, -2228, 682, -2243, 651, -2264, 624, -2268, 606, -2247, 526, -2232,
    511, -2173, 480, -2151, 454, -2144, 437, -2165, 416, -2165, 405, -2107, 342, -2095, 308, -2032,
    275, -1951, 251, -1905, 244, -1847, 260, -1830, 258, -1786, 154, -1773, 132, -1760, 123, -66,
    123, 1865, 123, 1882, 132, 1900, 167, 1919, 176, 1938, 170, 1956, 141, 1965, 135, 1976, 185,
    1988, 198, 2087, 211, 2150, 227, 2232, 258, 2254, 272, 2267, 288, 2267, 306, 2250, 342, 2250,
    472, 2236, 642, 2236, 678, 2254, 803, 2235, 857, 2186, 896, 2064, 967, 1937, 1021, 1806, 1060,
    1588, 1110, 1371, 1139, 1257, 1148, 1199, 1163, 1162, 1159, 899, 1310, 732, 1400, 442, 1538,
    306, 1580, 179, 1610, 43, 1627,
  ],
  "vf-6": [
    -1299, 1593, -1326, 1594, -1334, 1590, -1325, 1537, -1330, 1528, -1337, 1525, -1356, 1523,
    -1373, 1517, -1419, 1516, -1579, 1497, -1720, 1475, -1726, 1465, -1715, 1441, -1652, 1423,
    -1647, 1418, -1650, 1412, -1744, 1348, -1842, 1275, -1852, 1274, -1864, 1292, -1872, 1297,
    -1888, 1293, -1896, 1284, -1896, 1273, -1890, 1268, -1878, 1268, -1875, 1259, -1880, 1246,
    -1893, 1227, -1918, 1219, -2013, 1155, -2047, 1119, -2055, 1103, -2068, 1087, -2085, 1033,
    -2084, 1010, -2076, 1041, -2072, 1044, -2071, 1038, -2081, 979, -2090, 960, -2094, 939, -2091,
    934, -2080, 931, -2070, 920, -2046, 929, -2038, 929, -2030, 922, -2027, 906, -2042, 820, -2052,
    785, -2091, 720, -2093, 705, -2085, 697, -2084, 690, -2095, 663, -2098, 639, -2116, 593, -2115,
    526, -2109, 509, -2096, 494, -2104, 477, -2103, 466, -2073, 415, -2041, 376, -2048, 366, -2076,
    351, -2078, 345, -2072, 337, -1809, 265, -1800, 268, -1798, 288, -1793, 294, -1755, 284, -1746,
    275, -1730, 226, -1703, 175, -1669, 129, -1655, 121, 1381, 121, 1576, 121, 1585, 127, 1601, 145,
    1633, 194, 1644, 201, 1698, 202, 1723, 191, 1728, 193, 1735, 203, 1758, 202, 1924, 215, 2040,
    236, 2100, 253, 2111, 262, 2110, 270, 2085, 288, 2063, 329, 2082, 434, 2095, 445, 2119, 451,
    2119, 556, 2100, 556, 2094, 563, 2097, 588, 2097, 661, 2103, 690, 2088, 752, 2057, 788, 1991,
    816, 1921, 837, 1698, 887, 1689, 892, 1695, 894, 1728, 888, 1983, 827, 2054, 800, 2067, 792,
    2079, 778, 2070, 793, 2013, 845, 1959, 884, 1899, 920, 1807, 960, 1674, 994, 1527, 1023, 1256,
    1070, 1204, 1083, 1161, 1087, 1125, 1086, 1116, 1091, 1104, 1111, 1093, 1117, 1086, 1115, 1076,
    1104, 1066, 1103, 783, 1266, 525, 1398, 411, 1448, 314, 1486, 303, 1485, 260, 1464, 262, 1470,
    294, 1488, 297, 1491, 294, 1496, 232, 1514, 129, 1538, 102, 1538, 72, 1546, -96, 1567, -319,
    1578, -485, 1578, -664, 1572, -870, 1562, -1112, 1543, -1161, 1542, -1171, 1545, -1190, 1560,
    -1242, 1583,
  ],
  "vf-5": [
    -1082, 1577, -1098, 1575, -1103, 1545, -1113, 1529, -1127, 1521, -1342, 1503, -1495, 1483,
    -1502, 1470, -1498, 1453, -1490, 1441, -1459, 1419, -1455, 1411, -1459, 1400, -1541, 1341,
    -1719, 1193, -1855, 1106, -1875, 1070, -1884, 982, -1872, 869, -1875, 843, -1882, 822, -1934,
    755, -1943, 730, -1934, 692, -1934, 621, -1929, 595, -1965, 549, -1976, 465, -1946, 406, -1892,
    345, -1764, 296, -1748, 298, -1735, 312, -1699, 298, -1692, 288, -1676, 221, -1660, 179, -1626,
    126, -1611, 120, 925, 120, 1466, 121, 1486, 137, 1525, 217, 1537, 228, 1566, 230, 1595, 222,
    1843, 250, 1888, 259, 1975, 296, 1982, 309, 1977, 320, 1921, 342, 1909, 360, 1927, 443, 1958,
    464, 1967, 482, 1967, 562, 1948, 595, 1946, 650, 1933, 738, 1923, 759, 1876, 814, 1822, 862,
    1739, 914, 1624, 960, 1446, 1004, 1111, 1065, 1073, 1076, 1052, 1093, 1007, 1102, 821, 1217,
    610, 1336, 395, 1441, 350, 1461, 283, 1480, 201, 1495, 56, 1512, -292, 1533, -730, 1537, -978,
    1529, -1032, 1563,
  ],
  "vf-mpv-7": [
    -1746, 1726, -1759, 1727, -1767, 1721, -1771, 1691, -1789, 1667, -1921, 1650, -1929, 1643,
    -1945, 1607, -1949, 1638, -1958, 1645, -2032, 1633, -2170, 1599, -2176, 1585, -2172, 1572,
    -2157, 1561, -2121, 1553, -2119, 1534, -2194, 1419, -2276, 1271, -2291, 1261, -2311, 1268,
    -2319, 1264, -2317, 1254, -2298, 1238, -2299, 1215, -2328, 1179, -2344, 1138, -2360, 1118,
    -2365, 1086, -2356, 1035, -2340, 1003, -2352, 952, -2348, 744, -2334, 680, -2304, 663, -2332,
    653, -2342, 643, -2365, 574, -2348, 541, -2295, 357, -2222, 336, -2143, 324, -2023, 280, -1778,
    255, -1741, 272, -1713, 271, -1697, 255, -1678, 209, -1637, 144, -1621, 128, -1602, 121, -1103,
    122, -1073, 144, -1018, 236, -997, 246, -964, 246, -948, 239, -940, 223, -933, 171, -907, 208,
    -890, 217, -705, 227, -271, 232, -238, 237, 1061, 237, 1145, 241, 1166, 231, 1208, 172, 1256,
    125, 1399, 121, 1709, 122, 1727, 131, 1750, 153, 1810, 237, 1824, 248, 1898, 253, 1907, 241,
    1908, 209, 1913, 201, 1939, 245, 1954, 255, 2167, 285, 2301, 321, 2363, 345, 2360, 354, 2333,
    365, 2281, 375, 2306, 390, 2318, 486, 2353, 510, 2363, 532, 2365, 643, 2359, 653, 2341, 661,
    2347, 680, 2344, 717, 2367, 814, 2364, 869, 2344, 904, 2315, 931, 2204, 1000, 2065, 1053, 1857,
    1101, 1380, 1169, 1316, 1165, 1285, 1179, 1269, 1169, 1256, 1170, 992, 1323, 705, 1471, 400,
    1597, 294, 1628, 164, 1655, -72, 1686, -525, 1705, -1182, 1700, -1639, 1677, -1653, 1681, -1690,
    1711,
  ],
  "vf-2": [
    -1134, 1624, -1150, 1623, -1153, 1592, -1161, 1578, -1170, 1572, -1212, 1564, -1274, 1557,
    -1357, 1544, -1407, 1532, -1417, 1522, -1417, 1513, -1410, 1505, -1379, 1486, -1331, 1464,
    -1325, 1455, -1380, 1298, -1411, 1198, -1439, 1088, -1459, 990, -1468, 962, -1477, 799, -1509,
    703, -1505, 593, -1509, 584, -1525, 572, -1528, 560, -1522, 378, -1541, 315, -1540, 308, -1535,
    302, -1490, 275, -1450, 257, -1419, 246, -1350, 228, -1329, 224, -1315, 225, -1276, 246, -1268,
    189, -1259, 157, -1247, 129, -1236, 122, 806, 122, 1372, 122, 1380, 129, 1388, 147, 1406, 213,
    1414, 214, 1421, 209, 1415, 196, 1417, 186, 1424, 182, 1433, 183, 1467, 196, 1495, 210, 1514,
    223, 1537, 245, 1545, 266, 1538, 339, 1540, 355, 1540, 462, 1536, 497, 1527, 518, 1531, 586,
    1527, 612, 1502, 710, 1463, 829, 1432, 883, 1417, 901, 1391, 925, 1343, 956, 1293, 975, 1224,
    993, 1084, 1022, 1058, 1034, 958, 1068, 935, 1072, 673, 1271, 569, 1344, 481, 1401, 319, 1491,
    258, 1515, 191, 1535, 94, 1556, -20, 1571, -248, 1588, -414, 1590, -431, 1592, -633, 1592, -650,
    1590, -849, 1588, -1034, 1579, -1077, 1608, -1096, 1615,
  ],
  "ec-van": [
    -188, 1949, -883, 1950, -901, 1947, -1177, 1947, -1196, 1944, -1510, 1942, -1631, 1930, -1699,
    1930, -1791, 1923, -1823, 1911, -1861, 1887, -1873, 1869, -1891, 1742, -1931, 1349, -1945, 1121,
    -1953, 851, -1953, 540, -1950, 486, -1976, 405, -1977, 385, -1971, 354, -1962, 332, -1950, 316,
    -1939, 309, -1688, 273, -1648, 279, -1638, 277, -1623, 216, -1602, 163, -1584, 129, -1569, 121,
    -931, 121, -918, 129, -901, 149, -856, 224, -845, 231, -91, 216, 1029, 197, 1038, 201, 1044,
    218, 1050, 221, 1061, 214, 1080, 177, 1103, 143, 1118, 127, 1129, 121, 1717, 121, 1731, 135,
    1762, 205, 1767, 211, 1869, 214, 1883, 229, 1934, 253, 1958, 273, 1972, 290, 1976, 306, 1966,
    430, 1980, 452, 1980, 514, 1975, 570, 1977, 590, 1974, 604, 1965, 617, 1956, 623, 1932, 629,
    1926, 638, 1930, 658, 1944, 674, 1944, 747, 1904, 821, 1898, 837, 1894, 950, 1899, 972, 1890,
    995, 1880, 1062, 1874, 1073, 1864, 1082, 1721, 1164, 1661, 1188, 1604, 1204, 1429, 1231, 1264,
    1248, 1229, 1250, 1191, 1248, 1083, 1250, 1072, 1262, 957, 1447, 886, 1551, 821, 1641, 708,
    1784, 674, 1816, 631, 1848, 596, 1869, 545, 1894, 477, 1914, 253, 1939, -1, 1947,
  ],
  "vf-wild": [
    -818, 1854, -827, 1854, -833, 1849, -825, 1817, -825, 1801, -832, 1791, -857, 1785, -958, 1779,
    -987, 1771, -997, 1762, -998, 1751, -967, 1714, -892, 1571, -888, 1555, -894, 1544, -1029, 1408,
    -1055, 1392, -1087, 1385, -2007, 1382, -2095, 1376, -2393, 1376, -2529, 1369, -2552, 1366,
    -2584, 1354, -2590, 1344, -2593, 1312, -2598, 1306, -2616, 1295, -2626, 1267, -2626, 1219,
    -2620, 1200, -2619, 1178, -2613, 1167, -2595, 1154, -2600, 1133, -2604, 1044, -2604, 929, -2600,
    900, -2589, 873, -2529, 825, -2497, 775, -2491, 759, -2500, 750, -2575, 734, -2626, 730, -2636,
    724, -2649, 692, -2654, 647, -2651, 628, -2656, 611, -2646, 564, -2637, 549, -2613, 535, -2497,
    505, -2234, 462, -2194, 458, -2184, 472, -2176, 475, -2075, 467, -2062, 458, -2048, 435, -2033,
    428, -1946, 417, -1917, 410, -1906, 402, -1839, 403, -1832, 395, -1842, 389, -1936, 391, -1941,
    387, -1939, 376, -1929, 364, -1920, 360, -1842, 360, -1827, 353, -1809, 280, -1785, 223, -1751,
    168, -1720, 130, -1703, 120, -1139, 121, -1120, 135, -1088, 175, -1034, 272, -1019, 277, -977,
    277, -965, 284, -952, 360, -947, 367, -938, 369, -870, 369, -715, 344, -562, 328, -488, 325,
    -222, 325, -47, 318, 390, 318, 1123, 315, 1181, 320, 1252, 334, 1324, 333, 1335, 331, 1344, 318,
    1343, 286, 1348, 278, 1408, 277, 1423, 270, 1470, 175, 1504, 127, 1515, 121, 2117, 122, 2141,
    148, 2158, 174, 2206, 264, 2254, 272, 2268, 292, 2280, 298, 2429, 319, 2477, 328, 2542, 348,
    2580, 368, 2621, 417, 2610, 440, 2620, 497, 2626, 574, 2629, 587, 2643, 603, 2662, 651, 2662,
    746, 2657, 755, 2634, 761, 2607, 801, 2607, 809, 2620, 836, 2620, 954, 2608, 1012, 2609, 1040,
    2598, 1085, 2584, 1094, 2533, 1106, 2536, 1110, 2558, 1113, 2557, 1123, 2548, 1133, 2468, 1178,
    2412, 1202, 2351, 1224, 2319, 1232, 2238, 1240, 2156, 1266, 2092, 1274, 2011, 1277, 1975, 1283,
    1813, 1293, 1781, 1299, 1703, 1302, 1596, 1315, 1567, 1314, 1486, 1299, 1453, 1300, 1427, 1293,
    1418, 1295, 1197, 1448, 1074, 1529, 860, 1660, 715, 1735, 692, 1752, 565, 1790, 488, 1806, 403,
    1817, 371, 1817, 335, 1823, 241, 1823, 219, 1826, -112, 1823, -170, 1817, -284, 1817, -358,
    1810, -527, 1807, -562, 1801, -646, 1799, -727, 1839, -760, 1848,
  ],
};
// </profiles>

await main();
