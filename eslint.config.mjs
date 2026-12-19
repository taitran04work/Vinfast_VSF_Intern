import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Tắt các rule định dạng trùng với Prettier
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".claude/**",
    "backend/**",
    // Bộ giải nén Draco chép nguyên từ three/examples (T-12), không phải mã của dự án
    "public/draco/**",
  ]),
]);

export default eslintConfig;
