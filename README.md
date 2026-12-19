# VinFast Web Clone 3D

> **Dự án thực tập — không phải website chính thức của VinFast.**

Bản dựng lại vinfastauto.com/vn_vi (ô tô, xe máy điện, trạm sạc, hậu mãi, tài khoản), song ngữ vi/en, có trình xem xe 3D.

- Đặc tả: [docs/SPEC.md](docs/SPEC.md)
- Kế hoạch và backlog: [docs/PLAN.md](docs/PLAN.md)

## Yêu cầu

- Node.js 22 (xem `.nvmrc`)
- Docker Desktop (để chạy PostgreSQL)

## Chạy local

```bash
npm install
cp .env.example .env.local
docker compose up -d db      # PostgreSQL tại localhost:5434
npm run dev                  # http://localhost:3000
```

## Scripts

| Lệnh                              | Mô tả                        |
| --------------------------------- | ---------------------------- |
| `npm run dev`                     | Dev server (Turbopack)       |
| `npm run build` / `npm start`     | Build và chạy bản production |
| `npm run lint`                    | ESLint                       |
| `npm run typecheck`               | Kiểm tra kiểu TypeScript     |
| `npm run format` / `format:check` | Prettier                     |

## Docker

```bash
docker build -t vinfast-web .
docker compose --profile app up --build   # app + db, http://localhost:3000
```

Image dùng output `standalone` của Next.js, chạy bằng user không phải root.

Bản build production chạy bằng `node .next/standalone/server.js` (Dockerfile đã làm sẵn); `next start` báo không hợp với `standalone`.

## Banner thực tập và chặn máy tìm kiếm

- Mọi trang có banner "Dự án thực tập — không phải website chính thức của VinFast". Người xem đóng được, mở trình duyệt lại (phiên mới) thì banner hiện lại.
- Site mặc định **không cho index**: thẻ meta `robots`, `/robots.txt` chặn toàn bộ và header `X-Robots-Tag: noindex, nofollow`.
- Biến `ALLOW_INDEXING=true` bỏ chặn, và phải đặt **lúc build** vì trang được render tĩnh. Với bài tập này không nên bật.

## Đa ngôn ngữ (vi/en)

- Mọi trang nằm dưới `src/app/[locale]/`; URL luôn có tiền tố `/vi` hoặc `/en`. `/` chuyển về `/vi` (xem `src/proxy.ts`).
- Chuỗi giao diện đặt trong `messages/vi.json` (file chuẩn) và `messages/en.json`. Không hardcode chữ trong component.
- `npm run i18n:check` báo key thiếu/thừa hoặc khác biến `{...}` giữa hai file (CI cũng chạy).
- Link nội bộ dùng `Link`, `useRouter`, `redirect` từ `@/i18n/navigation`, **không** dùng `next/link`.
- Server component: `getTranslations("Nav")`; client component: `useTranslations("Nav")`.
- Trang mới nhận `params` phải gọi `setRequestLocale(locale)` để render tĩnh (xem `src/app/[locale]/page.tsx`).
- Tiền: `format.number(gia, "currency")` → `1.079.000.000 ₫` / `VND 1,079,000,000`; giá rút gọn dùng `shortPrice()` trong `src/lib/format.ts` kèm message `Price.million` / `Price.billion`.

## Skill cho Claude Code (tuỳ chọn)

Dự án dùng 3 bộ skill, cài cục bộ vào `.claude/skills/` (đã nằm trong `.gitignore`, không commit):

| Skill                                                                                           | Dùng cho                                                           |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills)                               | Animation GSAP, ScrollTrigger, `useGSAP` trong React/Next.js       |
| [viettranx/3dviz-pro-max](https://github.com/viettranx/3dviz-pro-max)                           | Kiến thức dựng cảnh 3D: ánh sáng, chất liệu, rig camera, checklist |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Checklist UX, khả năng truy cập, hướng dẫn theo stack              |

```bash
git clone --depth 1 https://github.com/greensock/gsap-skills /tmp/gsap-skills
git clone --depth 1 --no-checkout https://github.com/viettranx/3dviz-pro-max /tmp/3dviz
git -C /tmp/3dviz sparse-checkout set --no-cone /skills/3dviz-pro-max/ && git -C /tmp/3dviz checkout main
git clone --depth 1 https://github.com/nextlevelbuilder/ui-ux-pro-max-skill /tmp/uiux
mkdir -p .claude/skills
cp -r /tmp/gsap-skills/skills/gsap-* /tmp/3dviz/skills/3dviz-pro-max /tmp/uiux/.claude/skills/ui-ux-pro-max .claude/skills/
```

Trên Windows, repo 3dviz-pro-max có đường dẫn quá dài nên bắt buộc dùng sparse-checkout như trên. Script của skill cần Python 3.

> **Lưu ý:** dự án clone thương hiệu có sẵn. Token trong `src/app/globals.css` là nguồn chuẩn. Không dùng lệnh `--design-system` của ui-ux-pro-max để thay màu/font.

## Quy trình làm việc

- Branch `feat/T-xx-ten-ngan` → Pull Request → 1 người review → squash merge vào `main`.
- CI (GitHub Actions) chạy format, lint, typecheck, build và build Docker image cho mỗi PR.
- Commit message: `feat(F-20): mô tả` (mã spec trong [docs/SPEC.md](docs/SPEC.md)).

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · PostgreSQL · Docker
