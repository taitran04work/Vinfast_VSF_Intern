#!/usr/bin/env node
/**
 * Dựng model 3D cách điệu (tự làm, không tải từ internet) cho các dòng xe máy điện VinFast.
 *
 *   node scripts/build-scooter-models.mjs                 # dựng tất cả
 *   node scripts/build-scooter-models.mjs rasad vero-x    # chỉ một số dòng
 *   OUT_DIR=... node scripts/build-scooter-models.mjs     # ghi ra thư mục khác (mặc định public/models)
 *
 * Mỗi "dòng" (family) là một dáng thân, dùng chung cho nhiều mã xe trong catalog (xem FAMILIES).
 * Cách làm giống scripts/build-car-models.mjs:
 * - Dáng hông của cả xe lấy từ ảnh sản phẩm nhìn ngang có nền trong suốt (public/images/vinfast/),
 *   đường bao (cả lỗ hổng) đã quy về mét và ghi sẵn ở SILHOUETTES cuối file.
 * - Mỗi mảng thân (ốp sau, yếm trước, sàn, yên, dè...) là trường khoảng cách có dấu (SDF): giao bo tròn
 *   của (1) vùng trên ảnh nhìn ngang = đường bao ảnh ∩ đa giác thô chia mảng, (2) bề ngang |x| theo
 *   bảng (z, y). Lưới tạo bằng Surface Nets, pháp tuyến lấy từ gradient, rồi giảm lưới bằng meshoptimizer.
 * - Đèn, ốp đen mặt trong yếm... là vùng trên bề mặt mảng: tam giác bị cắt đúng theo biên vùng.
 * - Bánh (lốp, vành, nan, đĩa phanh, mô tơ trục), phuộc, giảm xóc, ghi đông, gương dựng thủ tục.
 * Quy ước như xe ô tô: mét, tâm ở gốc (x, z), bánh chạm y = 0, đầu xe hướng +z; nút vehicle → body,
 * wheel_F, wheel_R (đặt ở tâm trục). Chỉ vật liệu "Car_Paint" được VehicleViewer đổi màu.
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
/** Giao bo tròn bán kính r của hai trường (hg_sdf fOpIntersectionRound) */
function andRound(a, b, r) {
  const ux = Math.max(r + a, 0);
  const uy = Math.max(r + b, 0);
  return Math.min(-r, Math.max(a, b)) + Math.hypot(ux, uy);
}
/** Nội suy theo bảng [[x, y], ...] (x tăng dần): spline đơn điệu bậc ba (Fritsch–Carlson), liền đạo hàm */
const pchipCache = new WeakMap();
function lerpTable(tab, x) {
  const n = tab.length;
  if (x <= tab[0][0]) return tab[0][1];
  if (x >= tab[n - 1][0]) return tab[n - 1][1];
  let m = pchipCache.get(tab);
  if (!m) {
    const d = [];
    for (let i = 0; i < n - 1; i++)
      d.push((tab[i + 1][1] - tab[i][1]) / (tab[i + 1][0] - tab[i][0]));
    m = new Array(n);
    m[0] = 0;
    m[n - 1] = 0;
    for (let i = 1; i < n - 1; i++)
      m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    pchipCache.set(tab, m);
  }
  let i = 1;
  while (x > tab[i][0]) i++;
  const [x0, y0] = tab[i - 1];
  const [x1, y1] = tab[i];
  const h = x1 - x0;
  const t = (x - x0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * m[i - 1] +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * m[i]
  );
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
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// ---------------------------------------------------------------- trường 2D (mặt nhìn ngang: u = z, v = y)
/** Khoảng cách có dấu tới tập đa giác kín (chẵn-lẻ: lỗ hổng tính là ngoài), âm ở trong */
function loopsSD(loops, u, v) {
  let d = Infinity;
  let inside = false;
  for (const pts of loops) {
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
  }
  return inside ? -Math.sqrt(d) : Math.sqrt(d);
}
/** Khoảng cách (không dấu) tới đường gấp khúc hở */
function lineDist(pts, u, v) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const ex = bx - ax;
    const ey = by - ay;
    const wx = u - ax;
    const wy = v - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1);
    best = Math.min(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
  }
  return Math.sqrt(best);
}
function loopsBounds(loops) {
  let u0 = Infinity,
    v0 = Infinity,
    u1 = -Infinity,
    v1 = -Infinity;
  for (const pts of loops)
    for (const [u, v] of pts) {
      u0 = Math.min(u0, u);
      v0 = Math.min(v0, v);
      u1 = Math.max(u1, u);
      v1 = Math.max(v1, v);
    }
  return [u0, v0, u1, v1];
}
/**
 * Lưới 2D chứa khoảng cách có dấu của tập đa giác, làm mờ Gauss (bo mềm góc, xoá răng cưa của ảnh),
 * lấy mẫu bicubic để gradient liên tục.
 */
function loopsGrid(loops, h, blur) {
  let [u0, v0, u1, v1] = loopsBounds(loops);
  const pad = 0.08 + blur * 3;
  u0 -= pad;
  v0 -= pad;
  u1 += pad;
  v1 += pad;
  const nu = Math.ceil((u1 - u0) / h) + 1;
  const nv = Math.ceil((v1 - v0) / h) + 1;
  let g = new Float32Array(nu * nv);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) g[j * nu + i] = loopsSD(loops, u0 + i * h, v0 + j * h);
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
  const fn = (u, v) => {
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
  fn.bounds = [u0 + pad, v0 + pad, u1 - pad, v1 - pad];
  return fn;
}

// ---------------------------------------------------------------- lưới tam giác
class Mesh {
  constructor() {
    this.P = [];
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
const mirrorX = Object.assign(
  (p, n) => [
    [-p[0], p[1], p[2]],
    [-n[0], n[1], n[2]],
  ],
  { flip: true },
);
const translate = (t) => (p, n) => [add(p, t), n];
function transformXF(origin, ex, ey, ez) {
  return (p, n) => [
    add(origin, add(add(scl(ex, p[0]), scl(ey, p[1])), scl(ez, p[2]))),
    norm(add(add(scl(ex, n[0]), scl(ey, n[1])), scl(ez, n[2]))),
  ];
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

// ---------------------------------------------------------------- SDF -> lưới (Surface Nets)
function gradient(f, x, y, z, e = 0.0008) {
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
/** Surface Nets trên lưới đều. symX: trường đối xứng qua x = 0 (chỉ tính nửa x >= 0) */
function polygonize(f, bmin, bmax, h, { symX = false } = {}) {
  let x0 = bmin[0];
  let nx = Math.ceil((bmax[0] - bmin[0]) / h) + 1;
  if (symX) {
    const half = Math.ceil(Math.max(-bmin[0], bmax[0]) / h) + 1;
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
  // biên lưới luôn ở ngoài
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        if (i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1)
          V[id(i, j, k)] = Math.max(V[id(i, j, k)], 1e-4);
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
        let sx = 0,
          sy = 0,
          sz = 0,
          cnt = 0;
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
    const ac = len(sub(mesh.p(a), mesh.p(c)));
    const bd = len(sub(mesh.p(b), mesh.p(d)));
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
        const in0 = V[id(i, j, k)] < 0;
        if (in0 !== V[id(i + 1, j, k)] < 0)
          quad(cid(i, j - 1, k - 1), cid(i, j, k - 1), cid(i, j, k), cid(i, j - 1, k), !in0);
        if (in0 !== V[id(i, j + 1, k)] < 0)
          quad(cid(i - 1, j, k - 1), cid(i - 1, j, k), cid(i, j, k), cid(i, j, k - 1), !in0);
        if (in0 !== V[id(i, j, k + 1)] < 0)
          quad(cid(i - 1, j - 1, k), cid(i, j - 1, k), cid(i, j, k), cid(i - 1, j, k), !in0);
      }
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
/** Cắt tam giác theo đường 0 của g(p) (NaN = bỏ qua); đỉnh mới chiếu lại lên mặt f */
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
    const edge = len(sub(mesh.p(b), mesh.p(a)));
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
function raycast(f, o, dir, maxT = 4) {
  let t = 0;
  let prev = f(...o);
  for (let it = 0; it < 4000 && t < maxT; it++) {
    const step = Math.max(Math.abs(prev) * 0.5, 0.001);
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
/** Giảm lưới (giữ biên) với sai số tuyệt đối err (m); pháp tuyến tham gia sai số */
function simplifyMesh(m, err) {
  if (m.I.length < 900) return m;
  const w = err / 0.03;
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

// ---------------------------------------------------------------- hình học thủ tục
/** Tiện tròn quanh trục x: profile [[r, x], ...]; pháp tuyến ở bên trái chiều đi của profile */
function lathe(profile, segs, { phase = 0 } = {}) {
  const m = new Mesh();
  const n2 = profile.map((p, i) => {
    const prev = profile[Math.max(0, i - 1)];
    const next = profile[Math.min(profile.length - 1, i + 1)];
    const dr = next[0] - prev[0];
    const dx = next[1] - prev[1];
    const l = Math.hypot(dr, dx) || 1;
    return [-dx / l, dr / l];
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
/** Lăng trụ từ đa giác lồi CCW (u, v), dày theo w từ w0 tới w1, có hai mặt đáy */
function prism(poly, w0, w1) {
  const m = new Mesh();
  const c = [
    poly.reduce((a, p) => a + p[0], 0) / poly.length,
    poly.reduce((a, p) => a + p[1], 0) / poly.length,
  ];
  const top = m.vert([c[0], c[1], w1], [0, 0, 1]);
  const ring = poly.map((p) => m.vert([p[0], p[1], w1], [0, 0, 1]));
  for (let i = 0; i < poly.length; i++) m.tri(top, ring[i], ring[(i + 1) % poly.length]);
  const bot = m.vert([c[0], c[1], w0], [0, 0, -1]);
  const ringB = poly.map((p) => m.vert([p[0], p[1], w0], [0, 0, -1]));
  for (let i = 0; i < poly.length; i++) m.tri(bot, ringB[(i + 1) % poly.length], ringB[i]);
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
/** Logo chữ V nằm trong mặt (u, v), dày theo +w */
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
/** Ống tròn chạy theo đường gấp khúc pts (bán kính r hoặc mảng r theo điểm), bịt hai đầu */
function tube(pts, r, segs = 12, caps = true) {
  const m = new Mesh();
  const R = (i) => (Array.isArray(r) ? r[i] : r);
  const n = pts.length;
  const T = pts.map((p, i) => norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
  let ref = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let N = norm(cross(cross(T[0], ref), T[0]));
  const rings = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      // vận chuyển song song khung
      N = norm(sub(N, scl(T[i], dot(N, T[i]))));
    }
    const B = cross(T[i], N);
    const ring = [];
    for (let s = 0; s <= segs; s++) {
      const th = (s / segs) * Math.PI * 2;
      const d = add(scl(N, Math.cos(th)), scl(B, Math.sin(th)));
      ring.push(m.vert(add(pts[i], scl(d, R(i))), d));
    }
    rings.push(ring);
  }
  for (let i = 0; i < n - 1; i++)
    for (let s = 0; s < segs; s++) {
      const a = rings[i][s],
        b = rings[i][s + 1],
        c = rings[i + 1][s + 1],
        d = rings[i + 1][s];
      m.tri(a, d, c);
      m.tri(a, c, b);
    }
  if (caps)
    for (const [i, sg] of [
      [0, -1],
      [n - 1, 1],
    ]) {
      const nn = scl(T[i], sg);
      const c = m.vert(pts[i], nn);
      const ring = rings[i].map((v) => m.vert(m.p(v), nn));
      for (let s = 0; s < segs; s++) {
        if (sg > 0) m.tri(c, ring[s], ring[s + 1]);
        else m.tri(c, ring[s + 1], ring[s]);
      }
    }
  return m;
}
/** Lò xo xoắn từ a tới b */
function spring(a, b, rCoil, rWire, turns) {
  const ax = norm(sub(b, a));
  const L = len(sub(b, a));
  let u = norm(cross(ax, Math.abs(ax[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(ax, u);
  const pts = [];
  const steps = Math.ceil(turns * 14);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const th = t * turns * Math.PI * 2;
    pts.push(
      add(add(a, scl(ax, t * L)), add(scl(u, Math.cos(th) * rCoil), scl(v, Math.sin(th) * rCoil))),
    );
  }
  return tube(pts, rWire, 6, false);
}
// SDF cơ bản
function sdCapsule(p, a, b, r) {
  const pa = sub(p, a);
  const ba = sub(b, a);
  const h = clamp(dot(pa, ba) / dot(ba, ba), 0, 1);
  return len(sub(pa, scl(ba, h))) - r;
}
function sdRoundBox(p, c, half, r) {
  const q = [
    Math.abs(p[0] - c[0]) - half[0] + r,
    Math.abs(p[1] - c[1]) - half[1] + r,
    Math.abs(p[2] - c[2]) - half[2] + r,
  ];
  return (
    Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) +
    Math.min(Math.max(q[0], q[1], q[2]), 0) -
    r
  );
}
function sdEllipsoid(p, c, r) {
  const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]];
  const k0 = len(q);
  const k1 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]);
  return k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r);
}
/** Chuyển p vào hệ toạ độ quay quanh trục x một góc a (độ nghiêng ra trước/sau) */
const rotX = (p, c, a) => {
  const y = p[1] - c[1];
  const z = p[2] - c[2];
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  return [p[0], c[1] + y * ca + z * sa, c[2] - y * sa + z * ca];
};

// ---------------------------------------------------------------- bánh xe
/**
 * Bánh cục bộ: trục x, tâm ở gốc, mặt +x là mặt nhìn thấy trong ảnh (bên trái xe).
 * spec: { R, w (bề ngang lốp), rim (bán kính mép vành), spokes, twin, spokeW, hubR, hubW,
 *         disc: { r, x } | null, motor: { r, w } | null, drum: { r, w } | null }
 */
function buildWheel(spec) {
  const parts = new Parts();
  const { R, w, rim } = spec;
  const b = w / 2;
  // Lốp: mặt cắt tròn
  const Rm = rim + (R - rim) * 0.42;
  const a = R - Rm;
  const tp = [[rim - 0.004, b * 0.72]];
  for (let i = 0; i <= 24; i++) {
    const th = Math.PI / 2 - (i / 24) * Math.PI;
    const bulge = 1 + 0.06 * Math.cos(th) ** 2;
    tp.push([Rm + a * Math.cos(th), b * Math.sin(th) * bulge * (Math.cos(th) < 0.2 ? 1 : 1)]);
  }
  tp.push([rim - 0.004, -b * 0.72]);
  // đảo: từ +x đi qua mặt gai sang -x là đúng chiều (pháp tuyến ra ngoài)
  parts.add("Tire", lathe(tp, 72));
  // Vành: mép + lòng vành
  const rw = w * 0.78;
  parts.add(
    "Rim",
    lathe(
      [
        [rim + 0.002, -rw / 2],
        [rim - 0.01, -rw / 2 - 0.002],
        [rim - 0.016, -rw / 2 + 0.008],
        [rim - 0.016, rw / 2 - 0.008],
        [rim - 0.01, rw / 2 + 0.002],
        [rim + 0.002, rw / 2],
      ],
      72,
    ),
  );
  // Nan vành: lăng trụ từ moay-ơ ra vành
  const hubR = spec.hubR ?? 0.045;
  const sw = spec.spokeW ?? 0.022;
  const n = spec.spokes ?? 5;
  const toYZ = transformXF([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]);
  const spokeT = spec.spokeT ?? 0.016;
  const spokeX = spec.spokeX ?? 0.004;
  const mk = (th, r0, r1, w0, w1, dth = 0) => {
    const c0 = [Math.cos(th), Math.sin(th)];
    const th1 = th + dth;
    const c1 = [Math.cos(th1), Math.sin(th1)];
    const p0 = [-c0[1], c0[0]];
    const p1 = [-c1[1], c1[0]];
    const poly = [
      [c0[0] * r0 - p0[0] * w0, c0[1] * r0 - p0[1] * w0],
      [c1[0] * r1 - p1[0] * w1, c1[1] * r1 - p1[1] * w1],
      [c1[0] * r1 + p1[0] * w1, c1[1] * r1 + p1[1] * w1],
      [c0[0] * r0 + p0[0] * w0, c0[1] * r0 + p0[1] * w0],
    ];
    // bảo đảm CCW
    let A = 0;
    for (let i = 0; i < 4; i++)
      A += poly[i][0] * poly[(i + 1) % 4][1] - poly[(i + 1) % 4][0] * poly[i][1];
    if (A < 0) poly.reverse();
    return prism(poly, spokeX - spokeT / 2, spokeX + spokeT / 2);
  };
  const rOut = rim - 0.012;
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2 + 0.3;
    if (spec.twin) {
      for (const sg of [-1, 1])
        parts.add(
          spec.spokeMat ?? "Rim",
          mk(
            th,
            hubR * 0.9,
            rOut,
            sw * 0.5,
            sw * 0.32,
            sg * (spec.twin === true ? 0.16 : spec.twin),
          ),
          toYZ,
        );
    } else parts.add(spec.spokeMat ?? "Rim", mk(th, hubR * 0.9, rOut, sw * 0.75, sw * 0.45), toYZ);
  }
  // Moay-ơ
  const hw = (spec.hubW ?? 0.09) / 2;
  parts.add(
    "Rim",
    lathe(
      [
        [0, hw + 0.004],
        [hubR * 0.6, hw + 0.004],
        [hubR, hw - 0.004],
        [hubR, -hw + 0.004],
        [hubR * 0.6, -hw - 0.004],
        [0, -hw - 0.004],
      ],
      32,
    ),
  );
  // Mô tơ điện trong bánh sau (vỏ trống lớn)
  if (spec.motor) {
    const mr = spec.motor.r;
    const mw = spec.motor.w / 2;
    parts.add(
      spec.motor.mat ?? "Trim_Black",
      lathe(
        [
          [0, mw + 0.003],
          [mr * 0.55, mw + 0.003],
          [mr * 0.92, mw - 0.004],
          [mr, mw - 0.014],
          [mr, -mw + 0.014],
          [mr * 0.92, -mw + 0.004],
          [mr * 0.55, -mw - 0.003],
          [0, -mw - 0.003],
        ],
        48,
      ),
    );
    parts.add(
      "Rim",
      lathe(
        [
          [mr * 0.42, mw + 0.0045],
          [mr * 0.36, mw + 0.0045],
        ],
        32,
      ),
    );
    parts.add(
      "Rim",
      lathe(
        [
          [mr * 0.36, mw + 0.0045],
          [mr * 0.36, mw + 0.006],
          [0, mw + 0.006],
        ],
        32,
      ),
    );
  }
  // Đĩa phanh + heo dầu (mặt +x)
  if (spec.disc) {
    const { r, x } = spec.disc;
    parts.add(
      "Brake",
      lathe(
        [
          [r * 0.62, x - 0.0025],
          [r, x - 0.0025],
          [r, x + 0.0025],
          [r * 0.62, x + 0.0025],
        ],
        56,
      ),
    );
    parts.add(
      "Rim",
      lathe(
        [
          [r * 0.66, x - 0.002],
          [r * 0.66, x + 0.003],
          [hubR * 0.8, x + 0.003],
        ],
        32,
      ),
    );
    // heo dầu: khối bo tròn ôm mép đĩa, phía sau-trên
    const ang = spec.disc.caliper ?? 2.2;
    const cy = Math.cos(ang) * r * 0.86;
    const cz = Math.sin(ang) * r * 0.86;
    const f = (px, py, pz) =>
      sdRoundBox([px, py, pz], [x + 0.008, cy, cz], [0.016, 0.03, 0.03], 0.01);
    const cal = polygonize(
      f,
      [x - 0.02, cy - 0.05, cz - 0.05],
      [x + 0.04, cy + 0.05, cz + 0.05],
      0.004,
    );
    parts.add("Trim_Black", cal);
  }
  if (spec.drum) {
    const { r, w: dw } = spec.drum;
    parts.add(
      "Brake",
      lathe(
        [
          [r * 0.3, dw / 2 + 0.004],
          [r, dw / 2],
          [r, -dw / 2],
          [r * 0.3, -dw / 2 - 0.004],
        ],
        40,
      ),
    );
  }
  // logo V ở chụp giữa mặt ngoài
  const capX = spec.motor ? spec.motor.w / 2 + 0.006 : hw + 0.004;
  const lw = spec.motor ? spec.motor.r * 0.5 : hubR * 0.9;
  parts.add(
    "Chrome",
    vLogo(lw, lw * 0.62, lw * 0.12, 0.003),
    transformXF([capX, 0, 0], [0, 0, -1], [0, 1, 0], [1, 0, 0]),
  );
  return parts;
}

// ---------------------------------------------------------------- vật liệu
const MATERIALS = {
  Car_Paint: { color: [0.8, 0.8, 0.8, 1], metal: 0.4, rough: 0.3 },
  Trim_Black: { color: [0.018, 0.018, 0.02, 1], metal: 0, rough: 0.45 },
  Seat: { color: [0.03, 0.028, 0.027, 1], metal: 0, rough: 0.7 },
  Chrome: { color: [0.9, 0.9, 0.92, 1], metal: 1, rough: 0.12 },
  Glass: { color: [0.02, 0.025, 0.03, 1], metal: 0.1, rough: 0.05 },
  Light_Front: { color: [1, 1, 1, 1], metal: 0, rough: 0.2, emissive: [1, 1, 1] },
  Light_Rear: { color: [0.5, 0.02, 0.02, 1], metal: 0, rough: 0.25, emissive: [1, 0.04, 0.03] },
  Tire: { color: [0.03, 0.03, 0.032, 1], metal: 0, rough: 0.88 },
  Rim: { color: [0.55, 0.56, 0.58, 1], metal: 1, rough: 0.32 },
  Brake: { color: [0.42, 0.42, 0.44, 1], metal: 0.85, rough: 0.4 },
  Underbody: { color: [0.02, 0.02, 0.02, 1], metal: 0, rough: 0.9 },
};

// ---------------------------------------------------------------- dựng một dòng xe
const hzTab = (tab) => (z) => lerpTable(tab, z);
/** Bề ngang nửa |x| theo bảng z, nhân hệ số theo bảng y (nếu có) */
const HW = (tabZ, tabY) => {
  if (typeof tabZ === "number") return tabY ? (z, y) => tabZ * lerpTable(tabY, y) : () => tabZ;
  return tabY ? (z, y) => lerpTable(tabZ, z) * lerpTable(tabY, y) : (z) => lerpTable(tabZ, z);
};

/**
 * Mảng thân nhìn ngang: vùng = đường bao ảnh ∩ poly (đa giác thô; cạnh trùng đường bao có thể vẽ lố ra ngoài),
 * trừ khoảng hở quanh bánh; bề ngang hw(z, y); bo cạnh r.
 */
function sidePart(ctx, P) {
  const polyG = P.poly ? loopsGrid([P.poly], 0.003, P.blur ?? 0.0025) : null;
  const sil = P.sil === false ? null : ctx.sil;
  const hw = typeof P.hw === "function" ? P.hw : HW(P.hw, P.hy);
  const r = P.r ?? 0.03;
  const grow = P.grow ?? 0;
  const clr = P.clear === undefined ? 0.014 : P.clear;
  const wheels = ctx.wheelCircles;
  const shift = P.shiftX ?? 0;
  const f2 = (z, y) => {
    let d = polyG ? polyG(z, y) : -1;
    if (sil) d = Math.max(d, sil(z, y) - grow);
    if (clr !== null)
      for (const w of wheels) d = Math.max(d, w.R + clr - Math.hypot(z - w.z, y - w.R));
    return d;
  };
  // hộp bao
  let [u0, v0, u1, v1] = polyG ? polyG.bounds : sil.bounds;
  if (sil && polyG) {
    u0 = Math.max(u0, sil.bounds[0]);
    v0 = Math.max(v0, sil.bounds[1]);
    u1 = Math.min(u1, sil.bounds[2]);
    v1 = Math.min(v1, sil.bounds[3]);
  }
  // thu hẹp mặt bằng theo khoảng cách tới mép trước/sau của chính mảng (từng độ cao y): mũi yếm, đuôi xe
  let taper = null;
  if (P.taperF || P.taperR) {
    const step = 0.005;
    const ny = Math.ceil((v1 - v0) / step) + 1;
    const zF = new Float64Array(ny).fill(NaN);
    const zR = new Float64Array(ny).fill(NaN);
    for (let j = 0; j < ny; j++) {
      const y = v0 + j * step;
      for (let z = u1; z >= u0; z -= 0.004)
        if (f2(z, y) < 0) {
          zF[j] = z;
          break;
        }
      for (let z = u0; z <= u1; z += 0.004)
        if (f2(z, y) < 0) {
          zR[j] = z;
          break;
        }
    }
    // lấp chỗ trống + làm mượt theo y
    const fill = (a, def) => {
      let last = NaN;
      for (let j = 0; j < ny; j++) {
        if (Number.isNaN(a[j])) a[j] = last;
        else last = a[j];
      }
      last = NaN;
      for (let j = ny - 1; j >= 0; j--) {
        if (Number.isNaN(a[j])) a[j] = last;
        else last = a[j];
      }
      for (let j = 0; j < ny; j++) if (Number.isNaN(a[j])) a[j] = def;
    };
    fill(zF, u1);
    fill(zR, u0);
    const smooth = (a, k, pick) => {
      const o = new Float64Array(ny);
      for (let j = 0; j < ny; j++) {
        let s = 0,
          c = 0;
        for (let q = -k; q <= k; q++) {
          const v = a[clamp(j + q, 0, ny - 1)];
          s += v;
          c++;
        }
        o[j] = pick(s / c, a[j]);
      }
      return o;
    };
    const kk = Math.round((P.taperSmooth ?? 0.05) / step);
    const zFs = smooth(zF, kk, (m, v) => m);
    const zRs = smooth(zR, kk, (m, v) => m);
    const at = (a, y) => {
      const fj = clamp((y - v0) / step, 0, ny - 1);
      const j = Math.min(Math.floor(fj), ny - 2);
      return mix(a[j], a[j + 1], fj - j);
    };
    taper = (z, y) => {
      let k = 1;
      if (P.taperF) k *= lerpTable(P.taperF, Math.max(0, at(zFs, y) - z));
      if (P.taperR) k *= lerpTable(P.taperR, Math.max(0, z - at(zRs, y)));
      return k;
    };
  }
  const hwT = taper ? (z, y) => hw(z, y) * taper(z, y) : hw;
  const f = (x, y, z) => andRound(f2(z, y), Math.abs(x) - shift - hwT(z, y), r);
  let xm = 0;
  for (let z = u0; z <= u1; z += 0.02)
    for (let y = v0; y <= v1; y += 0.02) if (f2(z, y) < 0.01) xm = Math.max(xm, hw(z, y));
  return {
    f,
    lo: [-(xm + shift) - 0.02, v0 - 0.02, u0 - 0.02],
    hi: [xm + shift + 0.02, v1 + 0.02, u1 + 0.02],
  };
}
/** Tấm mỏng (kính chắn gió, ốp...) theo đường gấp khúc trong mặt ngang, bề ngang hw(y), uốn ra sau theo x² */
function platePart(ctx, P) {
  const hw = typeof P.hw === "function" ? P.hw : HW(P.hw, P.hy);
  const t = P.t ?? 0.004;
  const wrap = P.wrap ?? 0;
  const r = P.r ?? 0.003;
  const f = (x, y, z) => {
    const d2 = lineDist(P.line, z + wrap * x * x, y) - t;
    return andRound(d2, Math.abs(x) - hw(z, y), r);
  };
  const [u0, v0, u1, v1] = loopsBounds([P.line]);
  let xm = 0;
  for (let z = u0; z <= u1; z += 0.01)
    for (let y = v0; y <= v1; y += 0.01) xm = Math.max(xm, hw(z, y));
  const m = 0.02 + wrap * xm * xm;
  return { f, lo: [-xm - 0.02, v0 - 0.03, u0 - m - 0.03], hi: [xm + 0.02, v1 + 0.03, u1 + 0.03] };
}

async function buildScooter(cfg) {
  const t0 = Date.now();
  const sil = loopsGrid(
    SILHOUETTES[cfg.sil].map((a) => {
      const pts = [];
      for (let i = 0; i < a.length; i += 2) pts.push([a[i] / 1000, a[i + 1] / 1000]);
      return pts;
    }),
    0.003,
    0.0025,
  );
  const ctx = {
    sil,
    wheelCircles: [
      { z: cfg.wheelF.z, R: cfg.wheelF.R },
      { z: cfg.wheelR.z, R: cfg.wheelR.R },
    ],
  };
  const parts = new Parts();
  const sdfs = []; // để dò tia tìm điểm nóng
  const H = +(process.env.RES ?? cfg.res ?? 0.0045);
  await MeshoptSimplifier.ready;
  const err = cfg.simplifyErr ?? +(process.env.SIMP ?? 0.0005);
  const addSdf = (P, built, h, sym = true) => {
    const mesh = polygonize(built.f, built.lo, built.hi, h, { symX: sym });
    const groups = new Map();
    // cắt theo vùng vật liệu
    const regs = (cfg.regions ?? []).filter((r) =>
      r.parts ? r.parts.includes(P.name) : P.mat === "Car_Paint" && !r.only,
    );
    for (const r of regs) {
      const sd = r.poly
        ? (p) => loopsSD([r.poly], p[2], p[1])
        : r.front
          ? (p) => loopsSD([r.front], Math.abs(p[0]), p[1])
          : r.line
            ? (p) => lineDist(r.line, p[2], p[1]) - r.w
            : r.sd;
      splitBy(mesh, (p) => (!r.minX || Math.abs(p[0]) > r.minX ? sd(p) : NaN), built.f);
      r._sd = sd;
    }
    if (regs.length) setSdfNormals(mesh, built.f);
    for (let t = 0; t < mesh.I.length; t += 3) {
      const ids = [mesh.I[t], mesh.I[t + 1], mesh.I[t + 2]];
      const c = scl(ids.map((v) => mesh.p(v)).reduce(add), 1 / 3);
      const n = norm(ids.map((v) => mesh.n(v)).reduce(add));
      let mat = P.mat;
      for (const r of regs)
        if ((!r.minX || Math.abs(c[0]) > r.minX) && r._sd(c) < 0 && (!r.gate || r.gate(c, n))) {
          mat = r.mat;
          break;
        }
      if (!groups.has(mat)) groups.set(mat, []);
      groups.get(mat).push(...ids);
    }
    for (const [mat, I] of groups) {
      const m = new Mesh();
      m.P = mesh.P;
      m.N = mesh.N;
      m.I = I;
      parts.add(mat, simplifyMesh(compact(m), P.err ?? err));
    }
    if (P.hit !== false) sdfs.push(built.f);
  };
  for (const P of cfg.parts) {
    const built = P.line ? platePart(ctx, P) : sidePart(ctx, P);
    addSdf(P, built, P.h ?? H);
  }
  // chi tiết SDF tự do (gương, ốp ghi đông, tay nắm...): f(x, y, z), hộp lo/hi
  for (const B of cfg.blobs ?? []) {
    const built = { f: B.f, lo: B.lo, hi: B.hi };
    const mesh = B.sym === false ? null : null;
    void mesh;
    addSdf(
      { name: B.name, mat: B.mat, err: B.err, hit: B.hit },
      built,
      B.h ?? 0.003,
      B.sym !== false,
    );
  }
  // ống: phuộc, ghi đông, chân gương, tay dắt, gác chân...
  for (const T of cfg.tubes ?? []) {
    const m = tube(T.pts, T.r, T.segs ?? 14);
    parts.add(T.mat, m);
    if (T.mirror) parts.add(T.mat, m, mirrorX);
  }
  for (const S of cfg.springs ?? []) {
    const m = spring(S.a, S.b, S.rc, S.rw, S.turns);
    parts.add(S.mat ?? "Chrome", m);
    if (S.mirror) parts.add(S.mat ?? "Chrome", m, mirrorX);
  }
  const unionF = (x, y, z) => {
    let d = Infinity;
    for (const f of sdfs) d = Math.min(d, f(x, y, z));
    return d;
  };
  // logo V trước/sau
  const hot = {};
  for (const lg of cfg.logos ?? []) {
    const dir = lg.dir ?? (lg.rear ? [0, 0, 1] : [0, 0, -1]);
    const o = lg.o ?? [0, lg.y, lg.rear ? -1.5 : 1.5];
    const p = raycast(unionF, o, dir, 3);
    if (!p) {
      console.log("    ! không đặt được logo", JSON.stringify(lg));
      continue;
    }
    const nrm = norm(gradient(unionF, ...p));
    parts.add("Chrome", vLogo(lg.w, lg.w * 0.62, lg.w * 0.13, 0.004), placeOn(p, nrm, -0.001));
    if (lg.sym)
      parts.add("Chrome", vLogo(lg.w, lg.w * 0.62, lg.w * 0.13, 0.004), (q, n) =>
        mirrorX(...placeOn(p, nrm, -0.001)(q, n)),
      );
  }
  // bánh xe
  const wheelF = buildWheel(cfg.wheelF);
  const wheelR = buildWheel(cfg.wheelR);
  const wheels = [
    { name: "wheel_F", mesh: wheelF, t: [0, cfg.wheelF.R, cfg.wheelF.z] },
    { name: "wheel_R", mesh: wheelR, t: [0, cfg.wheelR.R, cfg.wheelR.z] },
  ];
  // căn giữa theo z (và x) theo hộp bao toàn xe
  let lo = [Infinity, Infinity, Infinity];
  let hi = [-Infinity, -Infinity, -Infinity];
  const grow = (p) => {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p[k]);
      hi[k] = Math.max(hi[k], p[k]);
    }
  };
  for (const m of parts.byMat.values()) for (let v = 0; v < m.vcount; v++) grow(m.p(v));
  for (const w of wheels)
    for (const m of w.mesh.byMat.values())
      for (let v = 0; v < m.vcount; v++) grow(add(m.p(v), w.t));
  const dz = -(lo[2] + hi[2]) / 2;
  for (const m of parts.byMat.values()) for (let v = 0; v < m.vcount; v++) m.P[v * 3 + 2] += dz;
  for (const w of wheels) w.t[2] += dz;
  const size = [hi[0] - lo[0], hi[1] - Math.min(0, lo[1]), hi[2] - lo[2]];
  // điểm nóng (sau khi dời theo z)
  const rd = (p) => p && p.map((v) => Math.round(v * 100) / 100);
  const ray = (o, d) => {
    const p = raycast(unionF, [o[0], o[1], o[2] - dz], d, 3);
    return p && rd([p[0], p[1], p[2] + dz]);
  };
  const hs = cfg.hot;
  const hotspots = {
    headlight: hs.headlightPt
      ? rd([hs.headlightPt[0], hs.headlightPt[1], hs.headlightPt[2] + dz])
      : ray([hs.headlight[0], hs.headlight[1], 1.6], [0, 0, -1]),
    seat: hs.seatPt
      ? rd([hs.seatPt[0], hs.seatPt[1], hs.seatPt[2] + dz])
      : ray([0, 1.6, hs.seat], [0, -1, 0]),
    wheel: rd([cfg.wheelF.w / 2 + 0.01, cfg.wheelF.R, cfg.wheelF.z + dz]),
    taillight: hs.taillightPt
      ? rd([hs.taillightPt[0], hs.taillightPt[1], hs.taillightPt[2] + dz])
      : ray([hs.taillight[0], hs.taillight[1], -1.6], [0, 0, 1]),
  };
  if (process.env.SHOW_DZ) console.log(`    dz: ${dz}`);
  console.log(`    ${parts.triangles} tam giác thân (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  return { parts, wheels, hotspots, size };
}

async function writeGlb(cfg, built, file) {
  const doc = new Document();
  doc.createBuffer();
  const mats = {};
  for (const [name, m0] of Object.entries(MATERIALS)) {
    const m = { ...m0, ...(cfg.materials?.[name] ?? {}) };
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
  for (const w of built.wheels)
    root.addChild(doc.createNode(w.name).setMesh(meshFrom(w.name, w.mesh)).setTranslation(w.t));
  for (const mat of doc.getRoot().listMaterials())
    if (!mat.listParents().some((p) => p.propertyType === "Primitive")) mat.dispose();
  if (!process.env.NODRACO) {
    doc.createExtension(KHRDracoMeshCompression).setRequired(true);
    await doc.transform(
      draco({
        method: "edgebreaker",
        quantizePosition: 14,
        quantizeNormal: 10,
        encodeSpeed: 3,
        decodeSpeed: 5,
      }),
    );
  }
  const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({
    "draco3d.encoder": await draco3d.createEncoderModule(),
    "draco3d.decoder": await draco3d.createDecoderModule(),
  });
  await io.write(file, doc);
  const tris = built.parts.triangles + built.wheels.reduce((a, w) => a + w.mesh.triangles, 0);
  return {
    tris,
    materials: doc
      .getRoot()
      .listMaterials()
      .map((m) => m.getName()),
  };
}

// ---------------------------------------------------------------- cấu hình từng dòng xe
/**
 * Các mảng dùng chung: ghi đông (ốp + tay lái + tay nắm + tay phanh), gương, phuộc trước, giảm xóc sau,
 * càng sau. Tham số đọc từ ảnh nhìn ngang (mét).
 */
function commonBits(o) {
  const tubes = [];
  const blobs = [];
  const springs = [];
  // Ghi đông: tay lái từ giữa ra hai bên, hơi vuốt về sau
  const hb = o.bar; // { y, z, half, sweep, gripLen, drop }
  if (hb) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = t * hb.half;
      pts.push([
        x,
        hb.y + (hb.rise ?? 0) * t - (hb.drop ?? 0) * t * t,
        hb.z - (hb.sweep ?? 0.05) * t * t,
      ]);
    }
    const bar = pts.filter((p) => p[0] <= hb.half - hb.gripLen + 0.005);
    tubes.push({
      mat: hb.barMat ?? "Chrome",
      pts: [[-0.0001, bar[0][1], bar[0][2]], ...bar.slice(1)],
      r: 0.011,
      mirror: true,
    });
    const g0 = bar[bar.length - 1];
    const end = pts[pts.length - 1];
    const gd = norm(sub(end, g0));
    const gripEnd = add(g0, scl(gd, hb.gripLen + 0.012));
    tubes.push({
      mat: "Trim_Black",
      pts: [
        add(g0, scl(gd, -0.005)),
        add(g0, scl(gd, 0.01)),
        add(g0, scl(gd, hb.gripLen - 0.01)),
        gripEnd,
      ],
      r: [0.0165, 0.0175, 0.0175, 0.016],
      mirror: true,
    });
    tubes.push({
      mat: "Chrome",
      pts: [gripEnd, add(gripEnd, scl(gd, 0.022))],
      r: 0.016,
      mirror: true,
    });
    // tay phanh: chạy song song phía trước tay nắm
    const lv0 = add(g0, [0.0, 0.0, 0.05]);
    const lv1 = add(add(g0, scl(gd, hb.gripLen - 0.02)), [0, -0.005, 0.06]);
    tubes.push({
      mat: "Brake",
      pts: [add(g0, [-0.02, 0, 0.02]), lv0, lv1],
      r: 0.0065,
      segs: 8,
      mirror: true,
    });
    // cụm công tắc ở gốc tay nắm
    blobs.push({
      name: "switch",
      mat: "Trim_Black",
      f: (x, y, z) =>
        sdRoundBox(
          [x, y, z],
          [g0[0] - 0.01, g0[1] + 0.004, g0[2] + 0.004],
          [0.022, 0.025, 0.03],
          0.012,
        ),
      lo: [g0[0] - 0.05, g0[1] - 0.04, g0[2] - 0.05],
      hi: [g0[0] + 0.03, g0[1] + 0.05, g0[2] + 0.05],
    });
  }
  // Gương: chân gương từ ghi đông lên, mặt gương bầu dục quay về sau
  const mr = o.mirror; // { base:[x,y,z], head:[x,y,z], size:[rx,ry,rz] }
  if (mr) {
    const s = mr.size ?? [0.07, 0.042, 0.022];
    const h = mr.head;
    const top = add(h, [-s[0] * 0.55, -s[1] * 0.6, 0.004]);
    tubes.push({
      mat: "Trim_Black",
      pts: [mr.base, add(mr.base, [0, 0.03, 0]), mix3(mr.base, top, 0.6), top],
      r: 0.0075,
      segs: 10,
      mirror: true,
    });
    const tilt = mr.tilt ?? 0.25;
    const fHead = (x, y, z) => {
      const p = rotX([x, y, z], h, 0.0);
      // nghiêng mặt gương quanh trục z (cao về phía ngoài)
      const dx = p[0] - h[0];
      const dy = p[1] - h[1];
      const q = [
        h[0] + dx * Math.cos(tilt) + dy * Math.sin(tilt),
        h[1] - dx * Math.sin(tilt) + dy * Math.cos(tilt),
        p[2],
      ];
      return sdEllipsoid(q, h, s);
    };
    const lo = [h[0] - s[0] - 0.02, h[1] - s[0] - 0.02, h[2] - s[2] - 0.02];
    const hi = [h[0] + s[0] + 0.02, h[1] + s[0] + 0.02, h[2] + s[2] + 0.02];
    blobs.push({
      name: "mirrorHead",
      mat: "Trim_Black",
      f: (x, y, z) => fHead(Math.abs(x), y, z),
      lo: [-hi[0], lo[1], lo[2]],
      hi,
      sym: true,
      mirrorGlass: true,
      h: 0.0025,
    });
  }
  // Phuộc trước: hai ống từ dưới yếm xuống trục bánh trước
  const fk = o.fork; // { top:[y,z], x, rUp, rLow, split }
  if (fk) {
    const axle = [fk.x, o.wheelF.R, o.wheelF.z + (fk.axleDz ?? 0)];
    const top = [fk.x, fk.top[0], fk.top[1]];
    const mid = mix3(top, axle, fk.split ?? 0.5);
    tubes.push({ mat: fk.upMat ?? "Chrome", pts: [top, mid], r: fk.rUp ?? 0.017, mirror: true });
    tubes.push({
      mat: fk.lowMat ?? "Trim_Black",
      pts: [add(mid, scl(norm(sub(top, axle)), 0.03)), axle],
      r: fk.rLow ?? 0.023,
      mirror: true,
    });
    tubes.push({
      mat: "Brake",
      pts: [
        [-fk.x - 0.01, axle[1], axle[2]],
        [fk.x + 0.012, axle[1], axle[2]],
      ],
      r: 0.009,
      segs: 10,
    });
  }
  // Giảm xóc sau: lò xo + ty
  for (const sh of o.shocks ?? []) {
    const a = [sh.x, sh.bottom[0], sh.bottom[1]];
    const b = [sh.x, sh.top[0], sh.top[1]];
    tubes.push({ mat: "Brake", pts: [a, b], r: 0.011, mirror: sh.both !== false });
    tubes.push({
      mat: sh.bodyMat ?? "Trim_Black",
      pts: [mix3(a, b, 0.55), b],
      r: 0.02,
      mirror: sh.both !== false,
    });
    if (sh.reservoir)
      tubes.push({
        mat: sh.reservoir,
        pts: [mix3(a, b, 0.72), mix3(a, b, 0.97)],
        r: 0.026,
        mirror: sh.both !== false,
      });
    springs.push({
      a: mix3(a, b, 0.08),
      b: mix3(a, b, sh.reservoir ? 0.7 : 0.88),
      rc: 0.024,
      rw: 0.0045,
      turns: sh.turns ?? 8,
      mat: sh.springMat ?? "Chrome",
      mirror: sh.both !== false,
    });
  }
  return { tubes, blobs, springs };
}
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/**
 * Ghép cấu hình: o.parts (mảng thân), o.extra (blobs/tubes riêng), commonBits.
 * Gương: blob đầu gương có mặt kính (Chrome) ở mặt sau, xử lý bằng vùng theo pháp tuyến.
 */
function makeScooter(o) {
  const bits = commonBits(o);
  const regions = [...(o.regions ?? [])];
  // mặt kính gương: phần mặt sau của đầu gương
  if (o.mirror) {
    const h = o.mirror.head;
    regions.push({
      mat: "Chrome",
      parts: ["mirrorHead"],
      sd: (p) => (p[2] < h[2] ? -1 : 1),
      gate: (p, n) => n[2] < -0.55,
    });
  }
  return {
    ...o,
    regions,
    blobs: [...bits.blobs, ...(o.blobs ?? [])],
    tubes: [...bits.tubes, ...(o.tubes ?? [])],
    springs: [...bits.springs, ...(o.springs ?? [])],
  };
}
/** vùng trên mặt nhìn ngang (z, y), lọc theo pháp tuyến */
const sideRegion = (mat, poly, gate, extra = {}) => ({ mat, poly, gate, ...extra });

const FAMILIES = {
  // RASAD: dáng tay ga thể thao kiểu ADV, kính chắn gió, đèn LED, sàn có hầm giữa
  rasad: () =>
    makeScooter({
      sil: "rasad",
      slugs: ["rasad"],
      wheelF: {
        z: 0.725,
        R: 0.26,
        w: 0.11,
        rim: 0.19,
        spokes: 5,
        twin: 0.14,
        spokeW: 0.04,
        hubR: 0.04,
        hubW: 0.1,
        disc: { r: 0.11, x: 0.045, caliper: 2.4 },
      },
      wheelR: {
        z: -0.665,
        R: 0.24,
        w: 0.13,
        rim: 0.165,
        spokes: 5,
        twin: 0.14,
        spokeW: 0.04,
        hubR: 0.05,
        motor: { r: 0.08, w: 0.11 },
        disc: { r: 0.1, x: 0.062, caliper: 1.2 },
      },
      materials: {
        Rim: { color: [0.06, 0.06, 0.065, 1], metal: 0.6, rough: 0.35 },
        Chrome: { color: [0.78, 0.56, 0.4, 1], metal: 1, rough: 0.22 },
      },
      parts: [
        // ốp thân sau dưới yên
        {
          name: "rear",
          mat: "Car_Paint",
          poly: [
            [-1.1, 0.86],
            [-0.74, 0.79],
            [-0.55, 0.745],
            [-0.31, 0.66],
            [-0.1, 0.6],
            [0.05, 0.565],
            [0.12, 0.6],
            [0.12, 0.3],
            [0.1, 0.42],
            [-0.27, 0.44],
            [-0.4, 0.5],
            [-0.55, 0.56],
            [-0.78, 0.6],
            [-1.1, 0.6],
          ],
          hw: [
            [-0.98, 0.06],
            [-0.86, 0.1],
            [-0.65, 0.15],
            [-0.35, 0.165],
            [0.0, 0.15],
            [0.12, 0.13],
          ],
          hy: [
            [0.4, 0.85],
            [0.55, 1],
            [0.7, 1],
            [0.8, 0.85],
          ],
          taperR: [
            [0, 0.45],
            [0.06, 0.72],
            [0.2, 0.95],
            [0.35, 1],
          ],
          r: 0.05,
        },
        // hầm giữa sàn
        {
          name: "tunnel",
          mat: "Car_Paint",
          poly: [
            [0.0, 0.7],
            [0.32, 0.7],
            [0.32, 0.28],
            [0.17, 0.28],
            [0.1, 0.42],
            [0.0, 0.43],
          ],
          hw: 0.12,
          hy: [
            [0.3, 1.3],
            [0.45, 1],
            [0.6, 0.9],
          ],
          r: 0.04,
        },
        // yếm trước
        {
          name: "apron",
          mat: "Car_Paint",
          poly: [
            [0.26, 0.97],
            [0.42, 0.95],
            [0.62, 0.86],
            [0.95, 0.8],
            [0.95, 0.6],
            [0.7, 0.575],
            [0.6, 0.5],
            [0.52, 0.28],
            [0.26, 0.28],
          ],
          hw: [
            [0.27, 0.215],
            [0.42, 0.2],
            [0.55, 0.16],
            [0.66, 0.11],
            [0.74, 0.06],
          ],
          hy: [
            [0.3, 0.8],
            [0.5, 1],
            [0.8, 1],
            [0.95, 0.8],
          ],
          taperF: [
            [0, 0.3],
            [0.04, 0.55],
            [0.12, 0.85],
            [0.25, 1],
          ],
          r: 0.045,
        },
        // sàn để chân + gầm đen
        {
          name: "floor",
          mat: "Trim_Black",
          poly: [
            [0.56, 0.36],
            [0.17, 0.31],
            [0.1, 0.45],
            [-0.27, 0.47],
            [-0.42, 0.53],
            [-0.5, 0.35],
            [-0.42, 0.05],
            [0.56, 0.05],
          ],
          hw: [
            [-0.45, 0.12],
            [-0.3, 0.16],
            [0.3, 0.17],
            [0.5, 0.15],
          ],
          hy: [
            [0.1, 0.7],
            [0.2, 0.95],
            [0.3, 1],
          ],
          r: 0.03,
        },
        // yên
        {
          name: "seat",
          mat: "Seat",
          poly: [
            [-0.74, 0.95],
            [0.14, 0.95],
            [0.12, 0.55],
            [0.05, 0.545],
            [-0.1, 0.58],
            [-0.31, 0.64],
            [-0.55, 0.725],
            [-0.74, 0.77],
          ],
          hw: [
            [-0.72, 0.1],
            [-0.6, 0.145],
            [-0.3, 0.16],
            [-0.05, 0.15],
            [0.07, 0.1],
          ],
          hy: [
            [0.55, 1],
            [0.7, 1],
            [0.84, 0.8],
          ],
          taperF: [
            [0, 0.55],
            [0.1, 1],
          ],
          r: 0.05,
        },
        // baga sau
        {
          name: "rack",
          mat: "Chrome",
          poly: [
            [-1.0, 0.9],
            [-0.6, 0.9],
            [-0.6, 0.775],
            [-1.0, 0.775],
          ],
          hw: [
            [-0.95, 0.09],
            [-0.65, 0.12],
          ],
          r: 0.012,
          grow: 0.002,
          materialsNote: "baga",
        },
        // chắn bùn sau + giá biển số
        {
          name: "hugger",
          mat: "Trim_Black",
          poly: [
            [-1.05, 0.67],
            [-0.8, 0.67],
            [-0.8, 0.5],
            [-0.88, 0.1],
            [-1.05, 0.1],
          ],
          hw: [
            [-1.0, 0.05],
            [-0.85, 0.07],
          ],
          r: 0.02,
          clear: 0.01,
        },
        // dè trước
        {
          name: "fender",
          mat: "Car_Paint",
          poly: [
            [0.62, 0.6],
            [1.05, 0.6],
            [1.05, 0.38],
            [0.62, 0.38],
          ],
          hw: [
            [0.6, 0.075],
            [0.85, 0.07],
            [0.98, 0.05],
          ],
          taperF: [
            [0, 0.5],
            [0.08, 1],
          ],
          r: 0.012,
          clear: 0.005,
        },
        // kính chắn gió
        {
          name: "screen",
          mat: "Glass",
          line: [
            [0.6, 0.86],
            [0.53, 1.02],
            [0.465, 1.16],
          ],
          t: 0.004,
          hw: (z, y) => mix(0.17, 0.11, clamp((y - 0.86) / 0.3, 0, 1)),
          wrap: 0.9,
        },
        // ốp đầu ghi đông
        {
          name: "head",
          mat: "Trim_Black",
          poly: [
            [0.24, 1.07],
            [0.45, 1.07],
            [0.45, 0.92],
            [0.24, 0.92],
          ],
          hw: [
            [0.24, 0.12],
            [0.4, 0.14],
          ],
          r: 0.03,
          clear: null,
        },
      ],
      regions: [
        {
          mat: "Light_Front",
          front: [
            [0, 0.705],
            [0.1, 0.745],
            [0.1, 0.775],
            [0.0, 0.735],
          ],
          gate: (p, n) => n[2] > 0.3 && p[2] > 0.5,
        },
        {
          mat: "Light_Front",
          front: [
            [0.02, 0.8],
            [0.09, 0.81],
            [0.09, 0.825],
            [0.02, 0.815],
          ],
          gate: (p, n) => n[2] > 0.2 && p[2] > 0.5,
        },
        {
          mat: "Chrome",
          line: [
            [-0.27, 0.49],
            [0.05, 0.48],
            [0.12, 0.46],
            [0.16, 0.38],
            [0.17, 0.3],
          ],
          w: 0.009,
          minX: 0.08,
          gate: (p, n) => Math.abs(n[0]) > 0.5,
        },
        {
          mat: "Chrome",
          line: [
            [0.44, 0.84],
            [0.5, 0.72],
            [0.47, 0.52],
          ],
          w: 0.011,
          minX: 0.08,
          gate: (p, n) => Math.abs(n[0]) > 0.5,
        },
        sideRegion(
          "Light_Rear",
          [
            [-1.1, 0.79],
            [-0.82, 0.79],
            [-0.8, 0.69],
            [-1.1, 0.67],
          ],
          (p, n) => n[2] < -0.2,
        ),
        // mặt trong yếm (nhìn từ chỗ ngồi) màu đen
        sideRegion(
          "Trim_Black",
          [
            [0.24, 0.3],
            [0.5, 0.3],
            [0.5, 1.0],
            [0.24, 1.0],
          ],
          (p, n) => n[2] < -0.45,
          { parts: ["apron"] },
        ),
      ],
      bar: { y: 1.0, z: 0.3, half: 0.34, sweep: 0.07, gripLen: 0.12, rise: 0.0, drop: 0.0 },
      mirror: { base: [0.23, 1.02, 0.3], head: [0.3, 1.19, 0.265], size: [0.07, 0.042, 0.02] },
      fork: { top: [0.62, 0.565], x: 0.075, split: 0.55 },
      shocks: [
        { x: 0.105, top: [0.6, -0.705], bottom: [0.28, -0.635], reservoir: "Chrome", turns: 9 },
      ],
      blobs: [
        // càng sau (mô tơ) hai bên
        {
          name: "arm",
          mat: "Rim",
          f: (x, y, z) => {
            const p = [Math.abs(x), y, z];
            return (
              sdCapsule(
                [0.095 + (p[0] - 0.095) * 2.2, p[1], p[2]],
                [0.095, 0.27, -0.4],
                [0.095, 0.24, -0.62],
                0.03,
              ) / 2.2
            );
          },
          lo: [-0.14, 0.18, -0.72],
          hi: [0.14, 0.32, -0.33],
        },
      ],
      logos: [{ y: 0.62, w: 0.06 }],
      hot: { headlight: [0.09, 0.74], seat: -0.25, taillight: [0.06, 0.74] },
    }),
  // VERO X: tay ga cổ điển hiện đại, yếm đứng, đèn pha trên ốp đầu, đèn định vị hình mũi tên ở yếm
  "vero-x": () =>
    makeScooter({
      sil: "verox",
      slugs: ["vero-x"],
      wheelF: {
        z: 0.695,
        R: 0.235,
        w: 0.1,
        rim: 0.17,
        spokes: 5,
        twin: 0.2,
        spokeW: 0.045,
        hubR: 0.04,
        hubW: 0.09,
        disc: { r: 0.1, x: 0.042, caliper: 2.3 },
      },
      wheelR: {
        z: -0.62,
        R: 0.22,
        w: 0.12,
        rim: 0.155,
        spokes: 10,
        spokeW: 0.018,
        hubR: 0.11,
        motor: { r: 0.115, w: 0.12 },
        drum: null,
      },
      materials: { Rim: { color: [0.05, 0.05, 0.055, 1], metal: 0.5, rough: 0.35 } },
      parts: [
        {
          name: "rear",
          mat: "Car_Paint",
          poly: [
            [-1.1, 0.77],
            [-0.72, 0.745],
            [-0.55, 0.725],
            [-0.3, 0.695],
            [-0.1, 0.66],
            [-0.12, 0.62],
            [-0.21, 0.36],
            [-0.45, 0.4],
            [-0.6, 0.44],
            [-0.78, 0.47],
            [-1.1, 0.5],
          ],
          hw: [
            [-0.98, 0.07],
            [-0.86, 0.12],
            [-0.6, 0.165],
            [-0.3, 0.165],
            [-0.15, 0.15],
          ],
          hy: [
            [0.4, 0.88],
            [0.55, 1],
            [0.66, 1],
            [0.76, 0.85],
          ],
          taperR: [
            [0, 0.5],
            [0.08, 0.75],
            [0.25, 1],
          ],
          r: 0.055,
        },
        {
          name: "mid",
          mat: "Trim_Black",
          poly: [
            [-0.14, 0.66],
            [0.07, 0.63],
            [0.08, 0.42],
            [0.05, 0.345],
            [0.36, 0.335],
            [0.5, 0.32],
            [0.52, 0.0],
            [-0.24, 0.0],
            [-0.4, 0.2],
            [-0.3, 0.36],
            [-0.22, 0.37],
          ],
          hw: [
            [-0.3, 0.13],
            [-0.1, 0.12],
            [0.1, 0.17],
            [0.4, 0.17],
          ],
          hy: [
            [0.05, 0.7],
            [0.2, 0.95],
            [0.34, 1],
            [0.4, 0.75],
          ],
          r: 0.03,
        },
        {
          name: "apron",
          mat: "Car_Paint",
          poly: [
            [0.39, 0.9],
            [0.5, 0.9],
            [0.8, 0.75],
            [0.8, 0.5],
            [0.62, 0.48],
            [0.52, 0.36],
            [0.47, 0.36],
            [0.44, 0.6],
            [0.41, 0.75],
          ],
          hw: [
            [0.38, 0.2],
            [0.5, 0.17],
            [0.6, 0.13],
            [0.68, 0.08],
          ],
          hy: [
            [0.35, 0.85],
            [0.5, 1],
            [0.75, 1],
            [0.9, 0.75],
          ],
          taperF: [
            [0, 0.3],
            [0.04, 0.55],
            [0.12, 0.85],
            [0.25, 1],
          ],
          r: 0.045,
        },
        {
          name: "legshield",
          mat: "Trim_Black",
          poly: [
            [0.27, 0.9],
            [0.42, 0.9],
            [0.46, 0.6],
            [0.5, 0.34],
            [0.27, 0.34],
          ],
          hw: [
            [0.27, 0.2],
            [0.45, 0.19],
          ],
          hy: [
            [0.35, 0.85],
            [0.5, 1],
            [0.75, 0.95],
            [0.9, 0.7],
          ],
          r: 0.04,
        },
        {
          name: "seat",
          mat: "Seat",
          poly: [
            [-0.74, 0.95],
            [0.14, 0.95],
            [0.12, 0.58],
            [0.05, 0.58],
            [-0.1, 0.64],
            [-0.3, 0.675],
            [-0.55, 0.705],
            [-0.74, 0.725],
          ],
          hw: [
            [-0.72, 0.12],
            [-0.6, 0.155],
            [-0.3, 0.165],
            [-0.05, 0.155],
            [0.07, 0.12],
          ],
          hy: [
            [0.6, 1],
            [0.72, 1],
            [0.8, 0.85],
          ],
          taperF: [
            [0, 0.55],
            [0.1, 1],
          ],
          taperR: [
            [0, 0.7],
            [0.08, 1],
          ],
          r: 0.055,
        },
        {
          name: "hugger",
          mat: "Trim_Black",
          poly: [
            [-1.06, 0.6],
            [-0.75, 0.52],
            [-0.72, 0.42],
            [-0.86, 0.3],
            [-1.06, 0.22],
          ],
          hw: [
            [-1.0, 0.05],
            [-0.8, 0.07],
          ],
          r: 0.018,
          clear: 0.012,
        },
        {
          name: "fender",
          mat: "Car_Paint",
          poly: [
            [0.6, 0.58],
            [1.0, 0.58],
            [1.0, 0.36],
            [0.6, 0.36],
          ],
          hw: [
            [0.6, 0.11],
            [0.75, 0.085],
            [0.9, 0.055],
          ],
          taperF: [
            [0, 0.45],
            [0.1, 1],
          ],
          r: 0.014,
          clear: 0.006,
        },
        {
          name: "cowl",
          mat: "Car_Paint",
          poly: [
            [0.22, 1.15],
            [0.6, 1.15],
            [0.6, 0.905],
            [0.22, 0.905],
          ],
          hw: [
            [0.22, 0.09],
            [0.35, 0.13],
            [0.48, 0.12],
            [0.53, 0.09],
          ],
          hy: [
            [0.9, 0.85],
            [1.0, 1],
            [1.1, 0.85],
          ],
          taperF: [
            [0, 0.6],
            [0.05, 0.9],
            [0.1, 1],
          ],
          r: 0.045,
          clear: null,
        },
      ],
      regions: [
        {
          mat: "Light_Front",
          parts: ["cowl"],
          sd: (p) => (p[2] > 0.455 ? -1 : 1),
          gate: (p, n) => n[2] > 0.25,
        },
        {
          mat: "Light_Front",
          line: [
            [0.555, 0.648],
            [0.6, 0.635],
            [0.645, 0.612],
          ],
          w: 0.012,
          minX: 0.04,
          gate: (p, n) => n[2] > -0.3,
        },
        {
          mat: "Light_Rear",
          poly: [
            [-1.1, 0.74],
            [-0.9, 0.74],
            [-0.9, 0.6],
            [-1.1, 0.6],
          ],
          gate: (p, n) => n[2] < -0.3,
        },
      ],
      bar: { y: 1.02, z: 0.335, half: 0.33, sweep: 0.06, gripLen: 0.12 },
      mirror: {
        base: [0.2, 1.05, 0.335],
        head: [0.27, 1.23, 0.33],
        size: [0.045, 0.06, 0.018],
        tilt: 0,
      },
      fork: { top: [0.47, 0.64], x: 0.07, split: 0.5 },
      shocks: [{ x: 0.1, top: [0.45, -0.66], bottom: [0.24, -0.6], turns: 6 }],
      tubes: [
        {
          mat: "Chrome",
          pts: [
            [0.13, 0.735, -0.55],
            [0.135, 0.79, -0.63],
            [0.125, 0.825, -0.7],
            [0.09, 0.838, -0.74],
            [0.0, 0.842, -0.752],
          ],
          r: 0.011,
          mirror: true,
        },
      ],
      blobs: [
        {
          name: "arm",
          mat: "Trim_Black",
          f: (x, y, z) =>
            sdCapsule(
              [0.1 + (Math.abs(x) - 0.1) * 2.2, y, z],
              [0.1, 0.22, -0.22],
              [0.1, 0.22, -0.6],
              0.04,
            ) / 2.2,
          lo: [-0.15, 0.15, -0.68],
          hi: [0.15, 0.29, -0.15],
        },
      ],
      logos: [{ y: 0.8, w: 0.06 }],
      hot: { headlight: [0.04, 1.03], seat: -0.3, taillight: [0.05, 0.67] },
    }),
};

async function main() {
  const only = process.argv.slice(2);
  mkdirSync(OUT_DIR, { recursive: true });
  for (const [slug, make] of Object.entries(FAMILIES)) {
    if (only.length && !only.includes(slug)) continue;
    const cfg = make();
    console.log(`==> scooter-${slug} (${cfg.slugs.join(", ")})`);
    const built = await buildScooter(cfg);
    const file = path.join(OUT_DIR, `scooter-${slug}.glb`);
    const { tris, materials } = await writeGlb(cfg, built, file);
    console.log(
      `    -> ${path.relative(ROOT, file)} (${(statSync(file).size / 1048576).toFixed(3)} MB, ${tris} tam giác)`,
    );
    console.log(
      `    kích thước D×R×C: ${built.size.map((v) => v.toFixed(3)).join(" × ")} m (x, y, z)`,
    );
    console.log(`    vật liệu: ${materials.join(", ")}`);
    console.log(`    hotspots: ${JSON.stringify(built.hotspots)}`);
  }
}

// ---------------------------------------------------------------- đường bao ảnh
/**
 * Đường bao nhìn ngang (mm, [z, y, z, y, ...], đầu xe +z, mặt đất y = 0): tách từ kênh alpha của ảnh
 * sản phẩm (public/images/vinfast/), tỉ lệ theo chiều dài thật ước lượng; vòng đầu là đường bao ngoài,
 * các vòng sau là lỗ hổng (khe giữa yên và yếm, lòng bánh...). Bóng đổ dưới bánh đã cắt bỏ.
 */
// <silhouettes>
const SILHOUETTES = {
  rasad: [
    [
      270, 1233, 267, 1231, 265, 1220, 281, 1145, 285, 1138, 289, 1137, 309, 1150, 316, 1135, 322,
      1102, 318, 1095, 320, 1065, 317, 1060, 318, 1054, 315, 1052, 301, 1053, 296, 1080, 281, 1094,
      277, 1106, 265, 1122, 252, 1132, 242, 1137, 234, 1139, 230, 1137, 227, 1130, 228, 1109, 239,
      1070, 245, 1061, 249, 1060, 255, 1063, 274, 1084, 278, 1085, 288, 1077, 292, 1054, 290, 1049,
      286, 1046, 267, 1042, 257, 1024, 239, 1018, 233, 1014, 230, 1007, 230, 998, 232, 989, 229,
      984, 230, 978, 227, 969, 198, 950, 195, 940, 198, 930, 208, 925, 215, 926, 232, 936, 244, 936,
      250, 933, 261, 937, 260, 931, 264, 919, 289, 880, 294, 880, 316, 892, 321, 892, 292, 874, 327,
      767, 326, 763, 320, 767, 316, 773, 315, 780, 310, 777, 310, 772, 313, 764, 321, 752, 332, 743,
      335, 718, 335, 707, 331, 680, 326, 667, 317, 653, 310, 647, 296, 637, 286, 634, 254, 616, 162,
      590, 142, 582, 90, 555, 84, 554, 80, 557, 76, 567, 82, 586, 80, 594, 90, 600, 88, 608, 61,
      659, 30, 706, 22, 715, 9, 724, -3, 727, -272, 727, -281, 730, -291, 737, -334, 778, -351, 792,
      -369, 802, -377, 802, -428, 794, -480, 794, -694, 824, -705, 823, -714, 815, -720, 808, -724,
      806, -813, 831, -892, 838, -896, 836, -896, 831, -886, 825, -813, 806, -805, 801, -798, 788,
      -789, 783, -791, 781, -835, 786, -874, 787, -877, 786, -878, 782, -876, 773, -850, 751, -817,
      725, -813, 719, -798, 703, -797, 699, -812, 674, -828, 661, -840, 656, -923, 638, -940, 624,
      -941, 620, -940, 617, -927, 616, -916, 611, -894, 610, -882, 613, -865, 611, -863, 608, -872,
      593, -883, 590, -886, 587, -888, 564, -910, 517, -915, 511, -926, 509, -933, 496, -932, 494,
      -926, 490, -927, 486, -963, 416, -964, 412, -962, 409, -958, 406, -944, 408, -929, 420, -831,
      550, -768, 601, -759, 603, -735, 620, -718, 624, -699, 615, -692, 609, -697, 603, -723, 523,
      -710, 515, -685, 509, -682, 510, -677, 521, -673, 521, -670, 519, -674, 516, -674, 514, -663,
      505, -663, 501, -666, 499, -677, 500, -680, 498, -679, 495, -669, 490, -668, 488, -671, 483,
      -681, 485, -684, 484, -685, 481, -681, 477, -681, 474, -706, 469, -738, 458, -767, 442, -798,
      419, -798, 423, -782, 441, -777, 465, -779, 468, -783, 469, -804, 461, -828, 448, -863, 421,
      -876, 407, -894, 382, -915, 342, -926, 306, -932, 264, -940, 238, -937, 237, -927, 242, -897,
      263, -887, 273, -883, 280, -874, 305, -884, 256, -884, 212, -879, 182, -872, 158, -858, 124,
      -851, 111, -828, 78, -798, 48, -757, 20, -721, 4, 791, 4, 817, 14, 834, 22, 867, 43, 883, 56,
      903, 77, 917, 93, 935, 121, 946, 144, 954, 166, 961, 190, 966, 222, 966, 264, 964, 277, 956,
      315, 946, 342, 928, 377, 907, 406, 878, 435, 853, 454, 855, 455, 902, 448, 905, 450, 903, 456,
      899, 461, 868, 479, 792, 516, 745, 536, 704, 534, 644, 526, 626, 522, 615, 511, 612, 510, 601,
      530, 601, 537, 632, 584, 642, 593, 671, 607, 692, 622, 704, 642, 712, 647, 719, 653, 720, 657,
      713, 678, 715, 684, 713, 692, 690, 735, 680, 745, 681, 752, 678, 760, 642, 814, 608, 858, 608,
      880, 611, 882, 616, 878, 622, 889, 620, 903, 607, 957, 596, 986, 597, 990, 608, 997, 608,
      1004, 600, 1013, 588, 1006, 585, 1007, 575, 1023, 563, 1038, 556, 1050, 508, 1101, 484, 1135,
      474, 1157, 468, 1157, 452, 1137, 449, 1123, 460, 1087, 483, 1044, 485, 1019, 483, 1010, 487,
      994, 432, 947, 393, 927, 389, 927, 392, 935, 388, 949, 391, 967, 394, 978, 405, 987, 405, 992,
      382, 1025, 377, 1030, 369, 1031, 367, 1033, 363, 1068, 343, 1066, 341, 1068, 336, 1096, 331,
      1101, 327, 1131, 317, 1159, 319, 1170, 316, 1180, 300, 1206, 285, 1218, 277, 1230,
    ],
    [
      460, 226, 471, 173, 482, 143, 497, 114, 517, 87, 542, 60, 567, 40, 595, 22, 624, 8, 625, 6,
      585, 9, 366, 18, 330, 21, 216, 24, 107, 24, 92, 23, 17, 23, 3, 21, -211, 19, -223, 18, -334,
      18, -340, 16, -386, 14, -511, 13, -523, 11, -538, 11, -540, 13, -519, 24, -495, 40, -478, 53,
      -458, 73, -444, 91, -427, 117, -418, 136, -415, 139, -319, 162, -281, 152, -273, 162, -262,
      169, -253, 183, -170, 175, -127, 140, -115, 132, -107, 130, -87, 130, -80, 128, 27, 128, 34,
      127, 89, 127, 96, 125, 320, 127, 357, 130, 389, 136, 417, 144, 442, 160, 450, 171,
    ],
    [
      -574, 547, -511, 511, -492, 497, -483, 487, -469, 463, -425, 360, -425, 357, -428, 356, -443,
      379, -456, 395, -488, 426, -529, 453, -566, 467, -596, 474, -593, 481, -603, 491, -594, 490,
      -588, 494, -589, 499, -598, 506, -595, 507, -588, 506, -583, 510, -584, 515, -591, 521, -578,
      524, -577, 528, -586, 536, -573, 539, -572, 542,
    ],
    [
      852, 288, 859, 286, 862, 274, 865, 247, 864, 227, 861, 213, 856, 208, 847, 208, 835, 212, 831,
      210, 832, 204, 845, 201, 851, 197, 853, 192, 852, 186, 842, 166, 839, 162, 833, 160, 824, 161,
      811, 166, 791, 175, 789, 178, 807, 210, 816, 250, 844, 284,
    ],
    [
      -612, 372, -588, 365, -571, 357, -550, 343, -547, 339, -549, 336, -569, 335, -573, 335, -575,
      337, -578, 352, -581, 355, -585, 356, -593, 353, -598, 342, -608, 345, -616, 351, -619, 365,
      -617, 369,
    ],
    [
      566, 240, 568, 241, 577, 238, 581, 226, 595, 219, 606, 193, 617, 177, 631, 163, 630, 137, 626,
      127, 620, 125, 612, 129, 597, 144, 578, 173, 570, 192, 563, 215, 562, 229,
    ],
    [
      749, 148, 754, 147, 794, 131, 797, 128, 797, 121, 794, 117, 781, 109, 758, 99, 729, 93, 715,
      92, 682, 95, 674, 99, 669, 110, 671, 140, 676, 142, 691, 138, 716, 138,
    ],
    [
      -688, 141, -652, 133, -634, 135, -612, 141, -608, 141, -581, 117, -581, 109, -588, 105, -622,
      96, -651, 96, -684, 104, -692, 110, -696, 118, -695, 129,
    ],
    [
      754, 391, 774, 385, 787, 379, 806, 366, 823, 351, 829, 342, 830, 333, 827, 325, 816, 311, 806,
      300, 803, 299, 788, 322, 774, 337,
    ],
    [
      -776, 224, -768, 210, -742, 198, -739, 194, -732, 180, -723, 168, -730, 147, -732, 143, -739,
      141, -744, 145, -759, 166, -770, 191, -776, 217,
    ],
    [
      -339, 203, -334, 204, -324, 201, -318, 196, -320, 193, -389, 179, -399, 177, -402, 179, -399,
      196, -396, 199, -386, 200, -352, 192, -344, 196,
    ],
    [
      -514, 178, -514, 173, -524, 154, -527, 150, -534, 146, -548, 146, -556, 152, -564, 159, -565,
      165, -562, 169,
    ],
  ],
  verox: [
    [
      360, 1335, 355, 1331, 351, 1303, 351, 1284, 349, 1278, 349, 1215, 351, 1210, 356, 1208, 361,
      1210, 371, 1220, 373, 1218, 373, 1154, 374, 1135, 371, 1117, 366, 1111, 363, 1103, 357, 1100,
      354, 1102, 335, 1164, 336, 1182, 327, 1212, 318, 1231, 312, 1234, 305, 1231, 299, 1219, 293,
      1185, 293, 1147, 296, 1136, 300, 1131, 307, 1131, 316, 1139, 326, 1152, 329, 1153, 343, 1109,
      345, 1096, 338, 1088, 304, 1063, 286, 1046, 280, 1043, 276, 1038, 269, 1032, 253, 1009, 243,
      969, 248, 948, 301, 845, 305, 845, 337, 861, 341, 862, 344, 860, 342, 856, 309, 840, 306, 836,
      335, 766, 350, 722, 358, 689, 348, 685, 340, 687, 330, 699, 331, 713, 329, 714, 324, 714, 322,
      712, 321, 698, 329, 678, 340, 664, 348, 657, 364, 658, 367, 656, 373, 619, 371, 574, 356, 498,
      327, 393, 300, 320, 296, 319, 240, 319, 193, 323, 187, 322, 164, 327, 65, 340, 57, 343, 55,
      346, 43, 405, 36, 460, 36, 476, 35, 483, 35, 532, 36, 544, 28, 564, 32, 570, 41, 571, 42, 573,
      42, 598, 59, 595, 64, 600, 88, 654, 93, 677, 87, 696, 74, 720, 53, 752, 37, 767, 20, 775, 7,
      778, -30, 779, -89, 773, -152, 769, -159, 768, -186, 768, -192, 766, -275, 766, -315, 781,
      -345, 786, -457, 794, -527, 802, -566, 809, -702, 837, -712, 835, -715, 832, -716, 826, -714,
      821, -707, 817, -706, 814, -707, 783, -703, 765, -697, 752, -681, 733, -683, 726, -696, 708,
      -722, 684, -734, 676, -764, 666, -788, 651, -824, 613, -864, 565, -888, 533, -896, 514, -895,
      507, -892, 504, -844, 485, -845, 465, -839, 454, -873, 398, -888, 396, -895, 389, -901, 375,
      -895, 366, -895, 361, -928, 306, -928, 300, -923, 289, -917, 288, -906, 294, -899, 301, -856,
      350, -762, 449, -755, 450, -723, 439, -721, 436, -748, 418, -772, 396, -791, 375, -807, 351,
      -817, 333, -830, 298, -836, 271, -840, 241, -838, 208, -830, 168, -821, 141, -804, 109, -781,
      79, -758, 56, -721, 30, -681, 12, -656, 4, -553, 4, -518, 15, -493, 27, -454, 53, -436, 69,
      -423, 84, -406, 107, -403, 109, -301, 143, -295, 140, -269, 149, -237, 155, -204, 155, -183,
      158, -180, 159, -179, 163, -180, 172, -186, 186, -185, 193, -182, 195, -170, 185, -163, 183,
      -160, 179, -151, 155, -150, 127, -145, 123, -111, 122, -93, 118, -84, 120, 45, 118, 51, 117,
      70, 117, 76, 113, 99, 113, 108, 117, 116, 117, 133, 115, 149, 110, 167, 115, 222, 115, 227,
      117, 230, 125, 234, 127, 335, 128, 389, 135, 413, 141, 432, 152, 437, 157, 453, 220, 459, 235,
      464, 195, 473, 158, 481, 136, 498, 106, 524, 72, 545, 53, 572, 33, 601, 18, 643, 4, 747, 4,
      787, 17, 814, 30, 854, 59, 871, 76, 884, 92, 900, 116, 915, 148, 921, 166, 929, 201, 931, 218,
      929, 264, 921, 299, 912, 326, 902, 346, 887, 368, 863, 398, 839, 418, 809, 438, 810, 439, 830,
      438, 860, 435, 873, 431, 878, 432, 878, 435, 860, 463, 854, 468, 786, 503, 738, 523, 704, 534,
      650, 548, 651, 552, 675, 576, 680, 588, 643, 666, 605, 730, 568, 786, 522, 844, 521, 846, 521,
      856, 513, 865, 497, 880, 486, 886, 461, 911, 446, 912, 438, 909, 430, 904, 426, 906, 423, 920,
      425, 924, 442, 927, 500, 928, 523, 934, 526, 939, 523, 970, 511, 1027, 494, 1070, 487, 1082,
      457, 1089, 396, 1097, 385, 1101, 386, 1109, 381, 1116, 383, 1122, 383, 1236, 389, 1253, 389,
      1266, 385, 1283, 370, 1325, 366, 1332,
    ],
    [
      754, 186, 764, 184, 785, 174, 799, 146, 798, 142, 778, 124, 774, 124, 767, 130, 760, 143, 754,
      144, 752, 140, 753, 136, 760, 126, 762, 113, 736, 102, 726, 110, 712, 130, 712, 147, 715, 157,
      733, 167,
    ],
    [
      812, 305, 816, 301, 822, 288, 827, 274, 833, 244, 833, 231, 827, 227, 802, 218, 787, 221, 774,
      225, 772, 228, 773, 248, 769, 268, 764, 282, 774, 295, 779, 300,
    ],
    [
      609, 186, 616, 184, 628, 172, 642, 162, 666, 154, 669, 151, 669, 137, 666, 129, 642, 106, 622,
      114, 607, 125, 595, 135, 582, 152, 584, 157, 600, 181,
    ],
    [
      683, 370, 709, 370, 734, 366, 741, 362, 744, 330, 736, 317, 730, 317, 708, 326, 684, 330, 668,
      364, 670, 367,
    ],
  ],
};
// </silhouettes>

await main();
