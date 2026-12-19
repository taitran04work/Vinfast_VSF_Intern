#!/usr/bin/env node
/**
 * Nén model 3D cho web (SPEC §8, T-11): assets-src/models/<file>.glb -> public/models/<slug>.glb
 *
 * File gốc tải từ Sketchfab (nặng 15–45 MB) để trong assets-src/ (gitignore, không commit).
 * Pipeline của gltf-transform `optimize`: gộp mesh/vật liệu trùng, giảm lưới (simplify),
 * nén hình học Draco, đổi texture sang WebP tối đa 1024px.
 *
 *   npm run models:optimize           # nén mọi model có file gốc
 *   npm run models:optimize -- vf-3   # chỉ một model
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_DIR = path.join(ROOT, "assets-src", "models");
const OUT_DIR = path.join(ROOT, "public", "models");

/**
 * simplifyRatio: tỉ lệ đỉnh giữ lại (1 = không giảm). simplifyError: sai số tối đa so với kích thước
 * model, chặn việc giảm lưới làm méo hình. Credit và giấy phép từng model ghi ở CREDITS.md.
 */
const MODELS = [
  { slug: "vf-3", file: "vinfast-vf3-plus-2026.glb", simplifyRatio: 0.5, simplifyError: 0.0005 },
  { slug: "vf-9", file: "vinfast-vf9.glb", simplifyRatio: 0.25, simplifyError: 0.001 },
];

const only = process.argv.slice(2);
const cli = path.join(ROOT, "node_modules", "@gltf-transform", "cli", "bin", "cli.js");
const mb = (file) => (statSync(file).size / 1048576).toFixed(1);

mkdirSync(OUT_DIR, { recursive: true });

for (const model of MODELS) {
  if (only.length && !only.includes(model.slug)) continue;
  const input = path.join(SRC_DIR, model.file);
  const output = path.join(OUT_DIR, `${model.slug}.glb`);
  if (!existsSync(input)) {
    console.log(`- ${model.slug}: chưa có ${path.relative(ROOT, input)}, bỏ qua`);
    continue;
  }

  console.log(`==> ${model.slug}: ${model.file} (${mb(input)} MB)`);
  execFileSync(
    process.execPath,
    [
      cli,
      "optimize",
      input,
      output,
      "--compress",
      "draco",
      "--texture-compress",
      "webp",
      "--texture-size",
      "1024",
      "--simplify-ratio",
      String(model.simplifyRatio),
      "--simplify-error",
      String(model.simplifyError),
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  console.log(`    -> ${path.relative(ROOT, output)} (${mb(output)} MB)`);
}
