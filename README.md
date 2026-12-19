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

## Quy trình làm việc

- Branch `feat/T-xx-ten-ngan` → Pull Request → 1 người review → squash merge vào `main`.
- CI (GitHub Actions) chạy format, lint, typecheck, build và build Docker image cho mỗi PR.
- Commit message: `feat(F-20): mô tả` (mã spec trong [docs/SPEC.md](docs/SPEC.md)).

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · PostgreSQL · Docker
