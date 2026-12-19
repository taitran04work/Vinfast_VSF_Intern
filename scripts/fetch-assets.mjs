#!/usr/bin/env node
/**
 * Tải ảnh VinFast mà code đang dùng về public/images/vinfast/ (SPEC §8, T-11).
 *
 * Ảnh lớn (rộng > 2560px hoặc > 300 KB) được thu nhỏ còn tối đa 2560px và nén lại bằng sharp,
 * định dạng theo đuôi file cục bộ (vd. PNG gốc lưu thành .webp).
 * Quy ước `ten.png.webp` / `ten.jpg.webp`: tải `ten.png` / `ten.jpg` trên CDN rồi đổi sang WebP.
 *
 * Code chỉ trỏ tới đường dẫn cục bộ `/images/vinfast/<path>`; script tìm mọi đường dẫn đó trong
 * src/ và messages/ (kể cả tên file truyền vào helper img()/${CMS} của src/data) rồi tải file
 * nào còn thiếu từ CDN gốc `https://static-cms-prod.vinfastauto.com/<path>`. Chạy lại an toàn:
 * file đã có thì bỏ qua.
 *
 *   npm run assets:fetch            # tải file còn thiếu
 *   npm run assets:fetch -- --check # chỉ báo file thiếu, exit 1 nếu có (dùng trong CI)
 *
 * PDF (sổ bảo hành, hướng dẫn) không tải: giữ link tới tài liệu gốc để repo không nặng thêm.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const CDN = "https://static-cms-prod.vinfastauto.com";
const LOCAL_PREFIX = "/images/vinfast/";
const OUT_DIR = path.join(ROOT, "public", "images", "vinfast");
const SCAN_DIRS = ["src", "messages"];
const IMAGE_EXT = /\.(webp|png|jpe?g|svg|avif|gif)$/i;

/** Tên file cục bộ khác tên trên CDN (tên gốc có dấu cách, hoặc đổi định dạng khi nén). */
const REMOTE_NAME = {
  "Outdoor_render-240510.webp": "Outdoor_render%20240510.png",
};
const MAX_WIDTH = 2560;
const OPTIMIZE_ABOVE = 300 * 1024;

const checkOnly = process.argv.includes("--check");

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.(tsx?|mdx?|json|css)$/.test(entry.name)) yield full;
  }
}

async function collect() {
  const found = new Set();
  const localRef = /\/images\/vinfast\/([^"'`\s)]+)/g;
  // Trong file khai báo `const CMS = "/images/vinfast"`, tên file đứng riêng trong chuỗi
  const bareFile = /["'`]([\w.-]+(?:\/[\w.-]+)*\.(?:webp|png|jpe?g|svg|avif|gif))["'`]/g;
  const cmsTemplate = /\$\{CMS\}\/([^"'`\s)]+)/g;

  for (const dir of SCAN_DIRS) {
    for await (const file of walk(path.join(ROOT, dir))) {
      const text = await readFile(file, "utf8");
      for (const m of text.matchAll(localRef)) found.add(m[1]);
      if (/const CMS = ["']\/images\/vinfast["']/.test(text)) {
        for (const m of text.matchAll(bareFile)) found.add(m[1]);
        for (const m of text.matchAll(cmsTemplate)) found.add(m[1]);
      }
    }
  }
  return [...found].filter((p) => IMAGE_EXT.test(p)).sort();
}

/** Tên file trên CDN ứng với đường dẫn cục bộ. */
function remoteName(rel) {
  if (REMOTE_NAME[rel]) return REMOTE_NAME[rel];
  const converted = rel.match(/^(.+\.(?:png|jpe?g))\.webp$/i);
  return converted ? converted[1] : rel;
}

async function download(rel) {
  const remote = `${CDN}/${remoteName(rel)}`;
  const res = await fetch(remote);
  if (!res.ok) throw new Error(`${res.status} ${remote}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error(`Không phải ảnh (${type}): ${remote}`);
  const target = path.join(OUT_DIR, rel);
  await mkdir(path.dirname(target), { recursive: true });
  const bytes = await optimize(Buffer.from(await res.arrayBuffer()), rel);
  await writeFile(target, bytes);
  return bytes.length;
}

/** Thu nhỏ và nén ảnh lớn; ảnh nhỏ (thường đã là webp tối ưu) giữ nguyên để không nén hai lần. */
async function optimize(input, rel) {
  const ext = path.extname(rel).toLowerCase();
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) return input;
  const { width = 0 } = await sharp(input).metadata();
  const sameFormat = path.extname(remoteName(rel)).toLowerCase() === ext;
  if (sameFormat && width <= MAX_WIDTH && input.length <= OPTIMIZE_ABOVE) return input;

  const image = sharp(input).resize({ width: MAX_WIDTH, withoutEnlargement: true });
  const output = await (
    ext === ".png"
      ? image.png({ palette: true, quality: 85, effort: 8 })
      : ext === ".webp"
        ? image.webp({ quality: 80 })
        : image.jpeg({ quality: 80, mozjpeg: true })
  ).toBuffer();
  // Cùng định dạng mà nén lại không nhỏ hơn (ảnh gốc đã tối ưu) thì giữ bản gốc
  return sameFormat && output.length >= input.length ? input : output;
}

const all = await collect();
const missing = all.filter((rel) => !existsSync(path.join(OUT_DIR, rel)));
console.log(`${all.length} ảnh được tham chiếu, thiếu ${missing.length}.`);

if (checkOnly) {
  for (const rel of missing) console.log(`  thiếu: ${LOCAL_PREFIX}${rel}`);
  process.exit(missing.length ? 1 : 0);
}

let total = 0;
const failed = [];
const queue = [...missing];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let rel = queue.shift(); rel; rel = queue.shift()) {
      try {
        const size = await download(rel); // cộng sau await: tránh mất cập nhật khi chạy song song
        total += size;
        console.log(`  ✓ ${rel}`);
      } catch (error) {
        failed.push(rel);
        console.error(`  ✗ ${rel}: ${error.message}`);
      }
    }
  }),
);

console.log(`Đã tải ${missing.length - failed.length} file, ${(total / 1048576).toFixed(1)} MB.`);
if (failed.length) process.exit(1);
