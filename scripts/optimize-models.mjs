#!/usr/bin/env node
/**
 * Nén model 3D cho web (SPEC §8, T-11): assets-src/models/<file>.glb -> public/models/<slug>.glb
 *
 * File gốc tải từ Sketchfab (nặng 15–45 MB) để trong assets-src/ (gitignore, không commit).
 * 1. Chuẩn hoá: đơn vị mét theo chiều dài xe thật, tâm xe ở gốc toạ độ, bánh chạm mặt đất (y = 0),
 *    đầu xe hướng theo trục z. Nhờ vậy VehicleViewer (T-12) đặt camera, bóng đổ như nhau cho mọi xe.
 * 2. gltf-transform `optimize`: gộp mesh/vật liệu trùng, giảm lưới (simplify), nén hình học Draco,
 *    đổi texture sang WebP tối đa 1024px. Tên vật liệu giữ nguyên (VehicleViewer đổi màu theo tên).
 *
 *   npm run models:optimize           # nén mọi model có file gốc
 *   npm run models:optimize -- vf-3   # chỉ một model
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { getBounds } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_DIR = path.join(ROOT, "assets-src", "models");
const OUT_DIR = path.join(ROOT, "public", "models");

/**
 * lengthM: chiều dài xe thật (mét, theo thông số VinFast) để quy đổi tỉ lệ.
 * simplifyRatio: tỉ lệ đỉnh giữ lại (1 = không giảm). simplifyError: sai số tối đa so với kích thước
 * model, chặn việc giảm lưới làm méo hình. paint: vật liệu sơn thân xe (đổi màu ở T-12).
 * Credit và giấy phép từng model ghi ở CREDITS.md.
 */
const MODELS = [
  {
    slug: "vf-3",
    file: "vinfast_vf3_plus_2026.glb",
    lengthM: 3.19,
    paint: "Blue_Car_Paint.001",
    simplifyRatio: 0.5,
    simplifyError: 0.0005,
  },
  {
    slug: "vf-9",
    file: "vinfast_vf9_model_no_interior.glb",
    lengthM: 5.118,
    paint: "Car_Paint.002",
    simplifyRatio: 0.25,
    simplifyError: 0.001,
  },
];

// Cần bộ giải nén Draco để đọc lại file đầu ra khi kiểm tra
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "draco3d.decoder": await draco3d.createDecoderModule() });
const cli = path.join(ROOT, "node_modules", "@gltf-transform", "cli", "bin", "cli.js");
const mb = (file) => (statSync(file).size / 1048576).toFixed(1);

/** Bọc cả scene trong node "vehicle" có scale + translation để chuẩn hoá vị trí và kích thước. */
async function normalize(input, output, lengthM) {
  const doc = await io.read(input);
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  const { min, max } = getBounds(scene);
  const scale = lengthM / (max[2] - min[2]);
  const wrapper = doc
    .createNode("vehicle")
    .setScale([scale, scale, scale])
    .setTranslation([
      (-(min[0] + max[0]) / 2) * scale,
      -min[1] * scale,
      (-(min[2] + max[2]) / 2) * scale,
    ]);
  for (const child of scene.listChildren()) wrapper.addChild(child);
  scene.addChild(wrapper);
  await io.write(output, doc);
  return scale;
}

async function report(file, paint) {
  const doc = await io.read(file);
  const { min, max } = getBounds(doc.getRoot().getDefaultScene());
  const size = max.map((v, i) => (v - min[i]).toFixed(2)).join(" x ");
  const materials = doc
    .getRoot()
    .listMaterials()
    .map((m) => m.getName());
  const hasPaint = materials.includes(paint);
  console.log(`    kích thước (R x C x D): ${size} m, đáy y = ${min[1].toFixed(3)}`);
  console.log(
    `    ${materials.length} vật liệu, sơn "${paint}": ${hasPaint ? "có" : "KHÔNG THẤY"}`,
  );
  if (!hasPaint) process.exitCode = 1;
}

{
  const only = process.argv.slice(2);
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
    const normalized = path.join(SRC_DIR, `${model.slug}.normalized.glb`);
    const scale = await normalize(input, normalized, model.lengthM);
    console.log(`    chuẩn hoá: tỉ lệ ${scale.toFixed(4)}, dài ${model.lengthM} m`);
    execFileSync(
      process.execPath,
      [
        cli,
        "optimize",
        normalized,
        output,
        "--compress",
        "draco",
        "--texture-compress",
        "webp",
        "--texture-size",
        "1024",
        // Không gộp vật liệu màu đơn thành texture bảng màu: sẽ mất vật liệu sơn cần đổi màu
        "--palette",
        "false",
        "--simplify-ratio",
        String(model.simplifyRatio),
        "--simplify-error",
        String(model.simplifyError),
      ],
      { stdio: ["ignore", "ignore", "inherit"] },
    );
    rmSync(normalized);
    console.log(`    -> ${path.relative(ROOT, output)} (${mb(output)} MB)`);
    await report(output, model.paint);
  }
}
