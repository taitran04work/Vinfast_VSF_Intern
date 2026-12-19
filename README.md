# VinFast – Website giới thiệu & đăng ký lái thử (VSF Intern)

Website giới thiệu dòng xe điện VinFast: trang chủ cuộn mượt với banner tràn viền tự chuyển cảnh, xem xe 3D 360° đổi màu sơn theo thời gian thực, trình cấu hình & tính giá, đăng ký lái thử / đặt cọc, so sánh xe và trang quản trị đơn đăng ký.

> Dự án học tập / tài liệu nội bộ – không phải website chính thức của VinFast. Giá và thông số mang tính tham khảo.

| Thư mục | Nội dung |
|---|---|
| [`client/`](client) | React + Vite + TypeScript, Tailwind v4, Framer Motion, Lenis, three.js / React Three Fiber |
| [`server/`](server) | ASP.NET Core Web API, Clean Architecture (Domain / Application / Infrastructure / Api / Tests), EF Core |
| [`docs/api-contract.md`](docs/api-contract.md) | Hợp đồng API giữa FE và BE (DTO, endpoint, mã lỗi, dữ liệu seed) |
| [`.github/workflows/`](.github/workflows) | CI (lint, typecheck, build, test, docker build) và deploy |

## Kiến trúc

```mermaid
flowchart LR
  subgraph Browser
    UI["React SPA<br/>React Router · TanStack Query"]
    R3F["Viewer 3D<br/>three · R3F · drei<br/>(lazy chunk)"]
    UI --> R3F
  end

  subgraph Client container
    NGINX["nginx<br/>static + /api proxy"]
  end

  subgraph Server container
    API["VinFast.Api<br/>Controllers · Swagger · Serilog<br/>ProblemDetails · Rate limit · CORS"]
    APP["VinFast.Application<br/>Use cases · DTO · FluentValidation"]
    DOM["VinFast.Domain<br/>Entities · Enums · Pricing"]
    INF["VinFast.Infrastructure<br/>EF Core · Seed · Migrations"]
    API --> APP --> DOM
    API --> INF --> APP
  end

  DB[("PostgreSQL<br/>(SQLite khi dev)")]

  UI -- "HTTP /api (axios)" --> NGINX --> API
  INF --> DB
```

Khi chạy dev không có nginx: Vite (5173) proxy `/api` và `/health` sang API (5080).

## Yêu cầu

- Node.js 20+ và npm
- .NET SDK 10
- Docker (chỉ khi chạy bằng docker compose)

Không cần cài PostgreSQL để chạy dev: server mặc định dùng SQLite (file `server/VinFast.Api/vinfast.dev.db`, tự tạo và seed khi khởi động).

## Chạy dev

Mở 2 terminal:

```bash
# Terminal 1 – API: http://localhost:5080  (Swagger: /swagger)
cd server/VinFast.Api
dotnet watch run
```

```bash
# Terminal 2 – Web: http://localhost:5173
cd client
npm install
npm run dev
```

Trang quản trị `/admin` cần khóa admin. Khi dev, khóa là `dev-admin-key-vinfast` (chỉ có trong `appsettings.Development.json`, production đọc từ biến môi trường `Admin__ApiKey`).

Muốn dùng PostgreSQL khi dev: đặt `Database__Provider=Postgres` và `ConnectionStrings__Default=...` (biến môi trường hoặc `dotnet user-secrets`). Với Postgres, server tự chạy EF migrations khi khởi động.

Đổi dữ liệu seed: sửa `server/VinFast.Infrastructure/Persistence/Seed/SeedData.cs`, tạo migration mới, rồi xoá `vinfast.dev.db` để SQLite tạo lại.

### Lệnh kiểm tra

```bash
# client
cd client
npm run lint        # ESLint (typescript-eslint, react-hooks, jsx-a11y)
npm run typecheck   # tsc strict
npm run format      # Prettier
npm run build       # build production → client/dist

# server
cd server
dotnet build VinFast.slnx
dotnet test VinFast.slnx
dotnet format VinFast.slnx --verify-no-changes
```

## Chạy bằng Docker

```bash
cp .env.example .env     # đổi POSTGRES_PASSWORD, ADMIN_API_KEY
docker compose up --build
```

Web chạy tại http://localhost:8080 (`CLIENT_PORT`). Compose gồm 3 service: `db` (postgres:16), `server` (API, tự migrate), `client` (nginx phục vụ SPA và proxy `/api` sang `server`). Build context là thư mục gốc repo, ví dụ `docker build -f client/Dockerfile .`.

## Biến môi trường

Không commit secret. Dùng `.env` (đã gitignore) hoặc User Secrets; `appsettings*.json` không chứa mật khẩu thật.

### Server (ASP.NET Core, dạng `Section__Key`)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `Database__Provider` | `Sqlite` (dev) / `Postgres` | Chọn CSDL |
| `ConnectionStrings__Default` | — | Chuỗi kết nối PostgreSQL |
| `ConnectionStrings__Sqlite` | `Data Source=vinfast.dev.db` (dev) | Chuỗi kết nối SQLite |
| `Admin__ApiKey` | — | Khóa cho `GET /api/registrations` (header `X-Api-Key`) |
| `Cors__AllowedOrigins__0` | `http://localhost:5173`, `:4173` (dev) | Origin frontend được phép gọi API |
| `ForwardedHeaders__Enabled` | `false` | Bật khi chạy sau reverse proxy |
| `RateLimiting__Registrations__PermitLimit` | `10` / 60s | Giới hạn POST đăng ký mỗi IP |
| `RateLimiting__Quotes__PermitLimit` | `120` / 60s | Giới hạn POST báo giá mỗi IP |

### Client (Vite, xem `client/.env.example`)

| Biến | Ý nghĩa |
|---|---|
| `VITE_API_BASE_URL` | URL API khi build production nếu FE và API khác domain; để trống khi cùng domain |
| `VITE_DEV_API_PROXY` | Đích proxy của Vite khi dev (mặc định `http://localhost:5080`) |
| `VITE_SITE_URL` | URL công khai, dùng cho Open Graph |

### docker compose (`.env` ở gốc)

`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `ADMIN_API_KEY`, `CLIENT_PORT`, `CLIENT_ORIGIN`.

## API

Chi tiết trong [`docs/api-contract.md`](docs/api-contract.md).

| Method | Path | Mô tả |
|---|---|---|
| GET | `/api/cars?type=SUV` | Danh sách xe (lọc theo `SUV`, `Mini`, `MPV`) |
| GET | `/api/cars/{slug}` | Chi tiết xe: phiên bản, màu, thông số, ảnh, model 3D |
| POST | `/api/quotes` | Tính giá theo phiên bản, màu, hình thức pin |
| POST | `/api/registrations` | Đăng ký lái thử / đặt cọc (idempotency key, rate limit) |
| GET | `/api/registrations` | Danh sách đăng ký, phân trang (admin, `X-Api-Key`) |
| GET | `/health` | Health check kèm kiểm tra DB |

Lỗi trả về dạng `application/problem+json` (ProblemDetails); lỗi validate có `errors` theo từng field để form hiển thị đúng chỗ.

## Frontend – các trang

| Route | Trang |
|---|---|
| `/` | Trang chủ: hero carousel, dòng xe theo tab, câu chuyện cuộn ngang, studio 3D, số liệu, dịch vụ, ưu đãi |
| `/o-to` | Tất cả mẫu xe, lọc theo loại |
| `/xe/:slug` | Chi tiết xe: tổng quan, xem 360°, phiên bản, thông số, thư viện ảnh |
| `/xe/:slug/cau-hinh` | Cấu hình & tính giá (state lưu trên URL: `phien-ban`, `mau`, `pin`) |
| `/dang-ky` | Đăng ký lái thử / đặt cọc (`?loai=lai-thu|dat-coc&xe=...`) |
| `/so-sanh` | So sánh xe |
| `/showroom` | Hệ thống showroom (dữ liệu minh hoạ) |
| `/admin` | Danh sách đăng ký (cần khóa admin) |
| `/nguon-anh` | Nguồn và giấy phép hình ảnh |

Chuyển động: Lenis cho cuộn mượt, Framer Motion cho hiệu ứng hiện dần khi cuộn, section cuộn ngang được ghim, parallax ảnh, chuyển trang. Tất cả tôn trọng `prefers-reduced-motion`. Viewer 3D tách chunk riêng, chỉ tải khi gần vào màn hình, tạm dừng render khi ra khỏi màn hình, và tự rơi về ảnh tĩnh nếu máy không có WebGL.

## Model 3D

- File: `client/public/models/vf-concept.glb`. Đây là model minh hoạ dùng chung cho mọi xe (Khronos glTF Sample “CarConcept”, CC BY 4.0), không phải model chính thức của VinFast.
- Mỗi xe có `modelUrl`, `bodyMaterialName`, `accentMaterialName` trong seed, nên có thể thay model riêng cho từng xe.
- Viewer đổi màu bằng cách tìm material theo tên (`Paint 1` = thân xe, `Paint 2` = chi tiết), rồi chuyển mượt màu, độ kim loại và độ nhám theo loại sơn.

Thay model mới:

```bash
npx @gltf-transform/cli optimize input.glb client/public/models/<ten>.glb \
  --compress draco --texture-compress webp --texture-size 2048
```

Giữ file dưới 5 MB, đặt tên material sơn khớp với `bodyMaterialName` / `accentMaterialName`, rồi cập nhật `modelUrl` trong seed. Bộ giải nén Draco (`/public/draco/`) và HDR môi trường (`/public/hdr/`) được tự host, không gọi CDN.

## Hình ảnh

Ảnh xe hiện lấy từ Wikimedia Commons theo giấy phép CC. Tác giả, giấy phép và vị trí dùng của từng ảnh được ghi trong `client/public/images/credits.json` và hiển thị ở trang `/nguon-anh`. Logo VinFast lấy từ Commons (public domain). Muốn thay bằng ảnh chính thức thì giữ nguyên đường dẫn trong `client/public/images/cars/<slug>/` (WebP), hoặc sửa đường dẫn trong seed và `client/src/data/`.

## Phân chia công việc gợi ý

| Thành viên | Phạm vi |
|---|---|
| A – Frontend UI/UX | Trang chủ, layout, chuyển động, responsive, dark mode, SEO, accessibility |
| B – Frontend 3D & nghiệp vụ | Viewer 3D, cấu hình & tính giá, form đăng ký, so sánh, admin |
| C – Backend & DevOps | API, CSDL, migrations, validate, test, Docker, CI/CD, deploy |

Hợp đồng chung giữa các phần là `docs/api-contract.md`; đổi API thì cập nhật file này trước.

## Deploy

- `ci.yml` chạy khi push lên `main` và trên mọi PR: lint, typecheck và build client; build, test và format-check server; build Docker image.
- `deploy.yml` build và đẩy image lên GHCR, sau đó cập nhật Azure Container Apps. Cần secret `AZURE_CREDENTIALS` và các variable `AZURE_RESOURCE_GROUP`, `ACA_SERVER_APP`, `ACA_CLIENT_APP`. Server tự chạy migration khi khởi động.

## Khác biệt so với spec ban đầu

| Spec | Thực tế | Lý do |
|---|---|---|
| .NET 8 | .NET 10 (`net10.0`) | Máy dev chỉ có SDK/runtime 10 |
| React 18 | React 19 | React Three Fiber v9 / drei v10 yêu cầu React 19 |
| pnpm | npm | Dùng `npm install` / `npm run dev` theo yêu cầu |
| PostgreSQL | SQLite khi dev, PostgreSQL khi Docker/production | Chạy ngay bằng `dotnet watch run`, không cần cài DB |
