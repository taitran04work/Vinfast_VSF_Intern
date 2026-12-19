// Kiểm tra messages/*.json có cùng bộ key và cùng biến {placeholder} với messages/vi.json.
// Chạy: npm run i18n:check (CI cũng chạy). Thoát mã 1 nếu lệch.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "messages");
const base = "vi.json";

function flatten(obj, prefix = "") {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, String(v)]],
  );
}

const vars = (s) =>
  [...s.matchAll(/\{(\w+)/g)]
    .map((m) => m[1])
    .sort()
    .join(",");
const load = (f) => new Map(flatten(JSON.parse(readFileSync(join(dir, f), "utf8"))));

const ref = load(base);
let errors = 0;

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== base)) {
  const other = load(file);
  for (const [key, value] of ref) {
    if (!other.has(key)) {
      console.error(`✗ ${file}: thiếu key "${key}"`);
      errors++;
    } else if (!other.get(key).trim()) {
      console.error(`✗ ${file}: key "${key}" rỗng`);
      errors++;
    } else if (vars(value) !== vars(other.get(key))) {
      console.error(`✗ ${file}: "${key}" khác biến {..} so với ${base}`);
      errors++;
    }
  }
  for (const key of other.keys()) {
    if (!ref.has(key)) {
      console.error(`✗ ${file}: thừa key "${key}" (không có trong ${base})`);
      errors++;
    }
  }
}

if (errors) {
  console.error(`\n${errors} lỗi.`);
  process.exit(1);
}
console.log(`✓ messages khớp với ${base} (${ref.size} key)`);
