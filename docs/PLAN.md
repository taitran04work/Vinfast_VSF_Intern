# VinFast Web Clone 3D — Kế hoạch thực thi

> v1.3 · 20/12/2026 (cập nhật theo phần đã làm B0–B4, tiến độ ở §6.5) · v1.2: backend là service FastAPI riêng, §6 Kế hoạch backend · Dựa trên [SPEC.md](SPEC.md) (mã `F-xx` / `NF-xx` tham chiếu spec)
> Team 3 người (A, B, C) · Deadline **T2 21/12/2026**. Giả định demo lúc **12:00 T2**; nếu khác thì dời các mốc tương ứng.

---

## 1. Nguyên tắc ra quyết định

1. **Demo end-to-end trước, độ giống sau.** Cuối CN phải chạy hết 8 tiêu chí nghiệm thu (SPEC §10), dù UI chưa hoàn hảo.
2. **Cắt phạm vi theo M → S → C.** Chỉ làm S/C khi M của người đó đã xong.
3. **Deploy sớm, deploy liên tục.** Mỗi lần merge vào `main` thì staging tự deploy.
4. **Dữ liệu ban đầu là code.** Xe, giá, phí, địa điểm có JSON seed trong repo; sau lần seed đầu, admin sửa trong DB qua `/admin` (F-50, SPEC §6.1).

## 2. Stack (chốt)

| Lớp           | Lựa chọn                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App           | Next.js 16 App Router, TypeScript strict (chỉ giao diện; không kết nối DB)                                                                              |
| UI            | Tailwind CSS (token từ site gốc: Mulish, `#1464F4`, `#3C3C3C`, radius 3px), shadcn/ui, Embla Carousel, Framer Motion                                    |
| 3D            | React Three Fiber, drei (`useGLTF`, `Environment`, `ContactShadows`, `Html`, `CameraControls`), gltf-transform (Draco)                                  |
| i18n          | next-intl, route `/vi` `/en`                                                                                                                            |
| Backend       | **FastAPI** (Python 3.12, uv) trong `backend/`, chạy sau Caddy ở `/api/v1/*` (SPEC §6)                                                                  |
| Data          | PostgreSQL 17 + SQLAlchemy 2.0 + Alembic; danh mục là `data/catalog/*.json` dùng chung cho Next và API                                                  |
| Auth          | Tự viết trong API: `bcrypt` + JWT (`PyJWT`) trong cookie `httpOnly`, chống CSRF bằng `Origin` + `SameSite=Lax` (SPEC §6.4)                              |
| Form          | Component client gọi `/api/v1/*`; Pydantic là nguồn chuẩn để validate; type TS sinh từ OpenAPI (`openapi-typescript`)                                   |
| Bản đồ        | react-leaflet + OSM + leaflet.markercluster                                                                                                             |
| Biểu đồ       | Recharts (so sánh nhiên liệu, trả góp)                                                                                                                  |
| Nội dung tĩnh | MDX (hậu mãi, pin, pháp lý, giới thiệu)                                                                                                                 |
| Deploy        | Docker (multi-stage) → **Azure VPS** (Caddy, HTTPS tự động) — phương án chính; **Render** + Render Postgres — dự phòng                                  |
| CI            | GitHub Actions: lint, typecheck, build (không cần DB/API); `backend/`: ruff + pytest với Postgres; deploy qua SSH, chạy Alembic trước khi đổi container |

## 3. Cấu trúc repo

```
src/app/[locale]/(site)/...       # trang công khai (SPEC §2)
src/app/[locale]/(account)/tai-khoan/...
src/app/[locale]/admin/...
src/app/api/health/route.ts      # health của container Next
src/components/{layout,ui,vehicle,three,booking,map,calculator,account}/
src/lib/api/{client,server}.ts    # gọi /api/v1 từ trình duyệt / từ Server Component
src/lib/api/schema.d.ts           # type sinh từ OpenAPI (npm run api:types)
src/lib/catalog/                  # đọc data/catalog/*.json cho trang công khai
src/content/{vi,en}/*.mdx
messages/{vi,en}.json
data/catalog/*.json               # danh mục dùng chung: xe, phiên bản, màu, pin, tỉnh, địa điểm, khung giờ + cây dịch vụ (services.json), phí, vay
backend/                          # FastAPI (SPEC §6.1): app/{routers,models,schemas,services}, alembic/, tests/
public/{images,models,brochures}/
```

## 4. Phân công theo spec

| Người                           | Phạm vi (mã spec)                                                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A — Lead / Layout / Content** | Setup, CI/CD, design tokens, F-01 Header + mega menu, F-02 Footer, F-05, F-06, F-10 Trang chủ, F-11 Danh sách, F-28 trang nội dung MDX, i18n (NF-04), SEO (NF-07), deploy |
| **B — Sản phẩm + 3D**           | F-30 3D viewer, F-12 Chi tiết ô tô, F-13 So sánh nhiên liệu, F-14 Chi tiết xe máy, F-24 So sánh xe, F-25 Lăn bánh, F-26 Trả góp, F-27; thu thập asset ảnh và model        |
| **C — Backend + Luồng**         | Backend FastAPI (SPEC §5–6), F-03 Auth, F-20 Đặt cọc + thanh toán giả lập, F-21 Lái thử, F-22 Dịch vụ, F-23 Bản đồ, F-40→F-44 Tài khoản, F-04 Lead form API, F-50 Admin   |

Giao diện giữa các nhóm (chốt trong 2 giờ đầu):

- `data/catalog/*.json` (C chốt cấu trúc, B góp dữ liệu specs) đọc qua `src/lib/catalog`: `getModels()`, `getModel(slug)`, `getLocations()`… Trang công khai chỉ đọc catalog, **không** gọi API (SPEC §6.1).
- API `/api/v1/*` (C viết), xem tài liệu tự sinh ở `/api/v1/docs`. A và B gọi qua `src/lib/api/{client,server}.ts`, không tự viết `fetch` rải rác.
- `components/three/VehicleViewer` (B viết) với props `{ modelUrl, colorHex, hotspots, mode }`, được dùng lại ở F-12, F-14, F-20, F-10.
- `components/ui/*` (A viết): Button, Tabs, Accordion, Select, Stepper, Swatch, Modal, Toast. B và C dùng chung.

## 5. Lịch chi tiết

### T7 19/12 — Nền móng (tối nay)

| Giờ         | A                                                                     | B                                                                       | C                                                                   |
| ----------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 19:00–21:00 | Init repo, Tailwind token, next-intl, ESLint/Prettier, Dockerfile, CI | Tìm và tải model 3D (VF 8, VF 3, 1 xe máy), kiểm tra license, nén Draco | Prisma schema, Postgres local (docker compose), seed tối thiểu 5 xe |
| 21:00–23:00 | Layout gốc, F-06, khung F-01/F-02                                     | Prototype `VehicleViewer`: xoay, đổi màu                                | F-03 đăng ký/đăng nhập chạy được                                    |
| 23:00       | **Mốc M0:** merge, **deploy lần 1 lên VPS** (trang trống + auth)      |                                                                         |                                                                     |

### CN 20/12 — Xây tính năng

| Giờ         | A                                                                     | B                                                                               | C                                                      |
| ----------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 08:00–12:00 | F-01 mega menu đầy đủ (desktop + mobile), F-02                        | F-12 trang VF 8: hero, màu/phiên bản + 3D, thông số tab                         | F-20 bước 1–2 (chọn xe, form, voucher, showroom)       |
| 12:00       | **Mốc M1:** sync 15', merge, deploy                                   |                                                                                 |                                                        |
| 13:00–17:00 | F-10 trang chủ 8 section                                              | F-30 hotspot, nội/ngoại thất, fallback; F-13; template trang xe dùng cho mọi xe | F-20 bước 3 + thanh toán giả lập + kết quả; F-40, F-41 |
| 17:00       | **Mốc M2:** chạy thử tiêu chí 1–4                                     |                                                                                 |                                                        |
| 18:00–22:00 | F-11 danh sách ô tô/xe máy, F-28 nội dung MDX (hậu mãi, pin, pháp lý) | F-14 xe máy, F-24, F-25, F-26                                                   | F-21, F-22, F-23 bản đồ + seed địa điểm, F-42, F-43    |
| 22:00       | **Mốc M3 — Feature freeze:** đủ 8 tiêu chí trên staging               |                                                                                 |                                                        |

### T2 21/12 — Hoàn thiện

| Giờ         | Việc                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------- |
| 07:00–09:00 | Fix bug theo checklist nghiệm thu; dịch nốt `en`                                                   |
| 09:00–10:30 | Polish UI so với site gốc (3 breakpoint), Lighthouse, tối ưu ảnh và model                          |
| 10:30–11:30 | README (chạy local, kiến trúc, credit), `CREDITS.md`, kịch bản demo, deploy bản cuối và tag `v1.0` |
| 11:30–12:00 | Tổng duyệt demo                                                                                    |

Nếu đến M2 bị trễ hơn 2 giờ, cắt theo thứ tự: F-50 → F-27 → F-44 → tin tức & phụ kiện (SPEC §2 #18–19) → F-24 → F-14 3D (giữ ảnh tĩnh).

## 6. Kế hoạch backend

Đặc tả ở [SPEC §5–§6](SPEC.md#5-mô-hình-dữ-liệu): backend là service **FastAPI (Python 3.12)** trong thư mục `backend/`, chạy sau Caddy ở `/api/v1/*`. Mục này nói **làm theo thứ tự nào, ai làm, xong thì kiểm tra thế nào**.

### 6.1 Hiện trạng lúc lập kế hoạch (20/12, trước B0; tiến độ hiện tại ở §6.5)

- **Đã có:**
  - Postgres trong `docker-compose.yml` (cổng 5434) và `deploy/compose.yml`;
  - Caddy, workflow build image GHCR và deploy qua SSH;
  - khung Server Action `submitLead`, `subscribeNewsletter` (validate xong, **chưa lưu**);
  - dữ liệu danh sách xe tĩnh ở `src/data/{home,listing}.ts`.
- **Chưa có:**
  - thư mục `backend/`, schema, migration, seed;
  - đăng nhập, mọi bảng giao dịch;
  - trang tài khoản và đặt cọc;
  - service `api` trong compose và route `/api/v1` trong Caddy.
- **Máy dev:** đã có `uv` (0.11), tự tải Python 3.12 khi chạy `uv sync`.

### 6.2 Giai đoạn

Mỗi giai đoạn kết thúc bằng một PR merge được, CI xanh, và deploy được lên VPS.

| GĐ  | Ticket                 | Nội dung                                                                                                                                                                                                                                                                                                                                                                     | Cần trước        | Ước lượng | Xong khi                                                                                                                                       |
| --- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| B0  | T-35                   | `uv init backend`; thêm FastAPI, SQLAlchemy, Alembic, psycopg, pydantic-settings, bcrypt, PyJWT, python-multipart, ruff, pytest. Viết `config.py`, `db.py`, handler lỗi theo định dạng SPEC §6.6, middleware kiểm tra `Origin`, `ratelimit.py`, `security.py`, `/api/v1/health`, `backend/Dockerfile`. Phía Next: rewrite dev `/api/v1/*`, `src/lib/api/{client,server}.ts`. | —                | 2,5 giờ   | `uv run fastapi dev` chạy; `http://localhost:3000/api/v1/health` trả `db: "ok"` qua rewrite; `ruff` và `pytest` xanh; `npm run build` vẫn pass |
| B1  | T-20                   | Chuyển danh mục sang `data/catalog/*.json` (thống nhất cấu trúc với B: model, variant, color, battery, location), `src/lib/catalog` đọc JSON cho Next. Viết models theo SPEC §5, migration `init`, `app/seed.py` upsert danh mục, voucher demo, 2 tài khoản.                                                                                                                 | B0               | 3 giờ     | `alembic downgrade base && alembic upgrade head` chạy sạch; seed chạy 2 lần không nhân đôi dữ liệu; trang `/o-to`, `/xe-may-dien` vẫn đúng     |
| B1+ | T-36 (A)               | Service `api` trong `deploy/compose.yml` (volume uploads, healthcheck), `handle /api/v1/*` trong Caddyfile, workflow build và đẩy image `-api`, job CI `backend` (ruff + pytest với Postgres), `deploy.sh` chạy `alembic upgrade head` và seed trước khi đổi `api`; thêm `SITE_URL`, `ENV`, `SEED_*`, `API_INTERNAL_URL` vào `.env` trên VPS.                                | B1               | 1,5 giờ   | Push nhánh → `https://<domain>/api/v1/health` trả `db: "ok"`; cố tình làm migrate lỗi thì bản cũ vẫn chạy                                      |
| B2  | T-21                   | Endpoint `/auth/*`, `/me`. Frontend: nối modal F-03, trang `/dat-lai-mat-khau`, chặn `/tai-khoan/*` ở `proxy.ts` (mở modal kèm `?next=`), trạng thái đăng nhập trên header do `AuthProvider` (client) gọi `GET /me` sau khi trang tải, để trang công khai vẫn prerender tĩnh (SPEC §6.3).                                                                                    | B1               | 3,5 giờ   | Đăng ký → F5 vẫn đăng nhập; đăng nhập sai 6 lần bị 429; đổi mật khẩu thì trình duyệt khác bị đăng xuất; gọi API với `Origin` lạ bị 403         |
| B3  | T-22, T-23, T-24       | `services/pricing.py`, `services/orders.py` (mã đơn, trạng thái). Endpoint `/vouchers/validate`, `/orders/quote`, `/orders`, `/orders/{code}`, `/mock-payment`, `/retry`. Frontend (ô tô `/dat-coc/o-to` và xe máy `/dat-coc/xe-may-dien` dùng chung luồng): bước 1 giữ lựa chọn trên URL; bước 2 voucher, tỉnh → showroom; bước 3, trang cổng giả lập, trang kết quả.       | B2               | 5,5 giờ   | SPEC §10 tiêu chí 3 và 4 chạy trên staging; sửa giá trong request thì đơn vẫn đúng giá; bấm "Thành công" hai lần thì lần hai bị 409            |
| B4  | T-25, T-26, T-27, T-29 | `/me/vehicles`, `GET /orders`, `/bookings`, `PATCH /me`, `/me/newsletter`; khung giờ và cây dịch vụ ở `data/catalog/services.json`. Frontend: layout tài khoản, Xe của tôi, Lịch sử giao dịch (tab đơn / lái thử / dịch vụ), form lái thử và dịch vụ, thông tin cá nhân.                                                                                                     | B2 (B3 cho F-40) | 4 giờ     | SPEC §10 tiêu chí 5; đơn vừa thanh toán hiện ngay trong lịch sử                                                                                |
| B5  | T-31 (A), T-28, T-30   | `/leads`, `/contact`, `/newsletter` (honeypot + rate-limit), đổi 2 Server Action cũ sang gọi API; `/locations` cho bản đồ; `/support-tickets` + file đính kèm.                                                                                                                                                                                                               | B1               | 3 giờ     | Lead và đăng ký nhận tin có dòng trong DB; SPEC §10 tiêu chí 6                                                                                 |
| B6  | T-32, T-37             | `/admin/*` + trang admin (4 bảng, đổi trạng thái, xuất CSV). Bổ sung pytest cho pricing, trạng thái đơn, quyền sở hữu.                                                                                                                                                                                                                                                       | B3               | 3 giờ     | Tài khoản admin đổi được trạng thái đơn; CI xanh                                                                                               |

Tổng khoảng **26 giờ công**, nhiều hơn phương án viết backend trong Next.js khoảng 2,5 giờ (thêm service, Docker, Caddy, client gọi API). Đường găng của buổi demo là **B0 → B1 → B2 → B3 → B4** (khoảng 18,5 giờ), phục vụ tiêu chí 3, 4, 5.

### 6.3 Phân việc và thứ tự

- **C** làm theo đường găng B0 → B1 → B2 → B3 → B4, mỗi giai đoạn một PR. Phần giao diện của từng giai đoạn có thể nhờ A làm song song khi endpoint đã có trên `/api/v1/docs`.
- **A** (đã xong phần Must của mình):
  - T-36 ngay sau khi B1 merge (A đã làm phần deploy ở T-10);
  - rồi T-31 (các form đã có khung do A viết);
  - rồi giao diện F-41, F-42.
- **B** chốt cùng C cấu trúc `data/catalog/*.json` **trước khi bắt đầu B1**, để trang chi tiết xe, so sánh, dự toán (Next) và tính giá (API) dùng chung một nguồn.
- **Hợp đồng giữa hai bên** là OpenAPI. Mỗi lần đổi endpoint thì chạy `npm run api:types` rồi commit `src/lib/api/schema.d.ts` cùng PR.

Mốc:

| Mốc | Khi nào        | Điều kiện                                                                               |
| --- | -------------- | --------------------------------------------------------------------------------------- |
| BE1 | Tối CN 20/12   | B0, B1, B1+ trên staging: `/api/v1/health` qua HTTPS trả `db: "ok"`, đủ bảng, seed xong |
| BE2 | Đêm CN 20/12   | B2 + B3 phần API: đăng nhập được trên staging, tạo được đơn qua `/api/v1/docs`          |
| BE3 | 09:00 T2 21/12 | B3 xong giao diện, B4 xong lái thử và lịch sử giao dịch: chạy được tiêu chí 3, 4, 5     |
| BE4 | 10:30 T2 21/12 | Đóng băng backend: chỉ sửa lỗi; seed lại dữ liệu demo sạch trên staging                 |

### 6.4 Thứ tự cắt nếu trễ

Cắt từ trên xuống, không động vào đường găng:

1. T-32 Admin (F-50, Could). Nếu cần xem dữ liệu khi demo thì dùng `/api/v1/docs` hoặc `psql`.
2. Phần pytest mở rộng của T-37 (giữ test pricing và test thanh toán hai lần).
3. File đính kèm của T-30. Nếu vẫn trễ, bỏ cả T-30.
4. Lý do huỷ nhận tin và thông tin cá nhân mở rộng trong T-29 (chỉ giữ đổi mật khẩu).
5. Đặt lịch dịch vụ T-27 lưu DB nhưng chưa hiện trong tài khoản.
6. `openapi-typescript`: viết tay type cho vài endpoint đang dùng.
7. Rate-limit chỉ giữ cho đăng nhập và quên mật khẩu.

Không cắt:

- tính giá trên server;
- điều kiện `user_id` khi truy vấn;
- kiểm tra `Origin`;
- không lưu CCCD đầy đủ (SPEC §1.4).

**Phương án lùi:** nếu đến mốc BE1 mà service `api` vẫn chưa chạy được trên VPS, quay về viết backend trong Next.js theo SPEC 1.1 (lịch sử git của `docs/SPEC.md`). Mô hình dữ liệu và quy tắc nghiệp vụ giữ nguyên.

### 6.5 Tiến độ (cập nhật 20/12/2026)

B0–B4 và B1+ đã lên staging (Deploy run 50575741692, commit `85ce3cf`). 75 test backend pass, cả trong job CI `backend`; `npm run build` pass, các trang mới đều prerender tĩnh.

| GĐ  | Commit       | Trạng thái                                                                                                                                                                                                                                                |
| --- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B0  | `4ef2720`    | Xong. Image Docker chạy được (health `db: "ok"`, docs tắt ở production, `Origin` lạ bị 403)                                                                                                                                                               |
| B1  | `ea8cecc`    | Xong. Migration lên/xuống sạch, seed chạy lại không nhân đôi                                                                                                                                                                                              |
| B1+ | `85ce3cf`    | Xong. Staging: `/api/v1/health` trả `db: "ok"`, đăng nhập demo được, `Origin` lạ bị 403, docs 404; image API hỏng thì quay về bản cũ (thử ở máy)                                                                                                          |
| B2  | `9f1d307`    | Xong. Header lấy trạng thái đăng nhập ở client thay vì `lib/api/server.ts` (xem dòng B2 ở §6.2)                                                                                                                                                           |
| B3  | `607ddee`    | Xong. Tiêu chí 3 và 4 đã bấm thử trên staging 20/12 (đơn VF WILD + VFDEMO5, thất bại → thử lại → thành công, lịch sử có đơn)                                                                                                                              |
| B4  | `977e369`    | Xong. Tiêu chí 5 đã bấm thử trên staging 20/12 (lái thử VF 3, dịch vụ VF WILD, hiện trong tab Lái thử / Dịch vụ)                                                                                                                                          |
| B5  | `650031c`    | Xong ở máy dev: `/leads`, `/contact`, `/newsletter` (ô bẫy bot, 5 lần/10 phút), `/support-tickets` có file đính kèm; trang `/tai-khoan/ho-tro`, `/tai-khoan/lien-he`. T-28 bản đồ xong từ trước. Lọc Phường xã chưa làm vì chưa có dữ liệu phường         |
| B6  | (commit này) | Xong ở máy dev, mở rộng so với kế hoạch: ngoài 4 bảng giao dịch, admin sửa được danh mục (xe, phiên bản, màu, pin, địa điểm, voucher, phí, gói vay). DB thành nguồn chuẩn, trang công khai cache theo tag và làm mới khi admin lưu (SPEC §6.1). 98 pytest |

Phát sinh ngoài kế hoạch: đặt cọc xe máy dùng chung luồng ô tô (route 7, Should); thêm `data/catalog/services.json`. Trang bản đồ lấy danh mục địa điểm qua `src/lib/catalog` (cache theo tag) để prerender tĩnh và lọc ngay ở trình duyệt; `GET /locations` vẫn có cho client khác. B6: admin sửa danh mục nên DB thay JSON làm nguồn chuẩn (SPEC §6.1, §6.10).

### 6.6 Quy ước khi viết code backend

- Chạy local:
  - `docker compose up -d db`;
  - `cd backend && uv sync && uv run alembic upgrade head && uv run python -m app.seed && uv run fastapi dev app/main.py`;
  - song song chạy `npm run dev` ở gốc repo.
- Mỗi endpoint theo thứ tự: schema Pydantic vào → dependency (`current_user`, `require_admin`, rate-limit) → gọi service → `response_model` ra. Không trả object ORM.
- Đổi model thì tạo migration mới (`alembic revision --autogenerate`) và đọc lại file sinh ra. Không sửa migration đã merge.
- Mã lỗi mới (`fields.*`, `error.code`) phải thêm bản dịch vào cả `messages/vi.json` và `messages/en.json` (`npm run i18n:check`).
- Phía Next, khi đọc dữ liệu người dùng trong Server Component, xem `node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md`: gọi API trong `<Suspense>`, không đặt trong `"use cache"`.

## 7. Backlog (ticket)

| ID   | Ticket                                                                                                                            | Spec           | Ưu tiên | Người   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------- | ------- |
| T-01 | Khởi tạo dự án, CI, Docker, docker-compose Postgres                                                                               | —              | M       | A       |
| T-02 | Design tokens + bộ `components/ui`                                                                                                | NF-06          | M       | A       |
| T-03 | next-intl + chuyển ngôn ngữ + định dạng tiền                                                                                      | NF-04          | M       | A       |
| T-04 | Header + 4 mega menu + hamburger + mobile drawer                                                                                  | F-01           | M       | A       |
| T-05 | Footer + newsletter                                                                                                               | F-02           | M       | A       |
| T-06 | Banner thực tập + `noindex`                                                                                                       | F-06, NF-07    | M       | A       |
| T-07 | Trang chủ: hero, ô tô, xe máy, hậu mãi, reveal, hệ sinh thái, công cụ, phụ kiện                                                   | F-10           | M       | A       |
| T-08 | Danh sách ô tô / xe máy + quy trình mua online                                                                                    | F-11           | M       | A       |
| T-09 | Trang nội dung MDX + pháp lý dạng accordion                                                                                       | F-28           | S       | A       |
| T-10 | Deploy VPS (Caddy, env, migrate, seed) + workflow deploy                                                                          | —              | M       | A       |
| T-11 | Thu thập asset ảnh/brochure; model 3D + license + nén                                                                             | §8             | M       | B       |
| T-12 | `VehicleViewer`: orbit, đổi màu, HDRI, shadow, loading, fallback                                                                  | F-30           | M       | B       |
| T-13 | Hotspot + camera fly-to + chế độ nội thất                                                                                         | F-30           | M       | B       |
| T-14 | Template trang chi tiết ô tô (tab dính, màu/phiên bản, specs, FAQ, CTA dính)                                                      | F-12           | M       | B       |
| T-15 | So sánh chi phí nhiên liệu + biểu đồ                                                                                              | F-13           | S       | B       |
| T-16 | Trang chi tiết xe máy                                                                                                             | F-14           | M       | B       |
| T-17 | So sánh xe                                                                                                                        | F-24           | S       | B       |
| T-18 | Dự toán lăn bánh (fee config theo tỉnh)                                                                                           | F-25           | S       | B       |
| T-19 | Dự toán trả góp + bảng trả hàng tháng                                                                                             | F-26           | S       | B       |
| T-20 | `data/catalog/*.json` + SQLAlchemy models + migration `init` + seed (upsert)                                                      | §5, §6.10      | M       | C       |
| T-21 | Auth trong API (`/auth/*`, `/me`) + modal, trang đặt lại mật khẩu, chặn ở `proxy.ts`                                              | F-03, §6.4     | M       | C       |
| T-22 | Đặt cọc bước 1 (lựa chọn lưu trong URL)                                                                                           | F-20           | M       | C       |
| T-23 | Đặt cọc bước 2 + voucher + chọn showroom + chặn khi chưa đăng nhập                                                                | F-20           | M       | C       |
| T-24 | Đặt cọc bước 3: `POST /orders`, cổng giả lập, `mock-payment`, `retry`, trang kết quả                                              | F-20, §6.8     | M       | C       |
| T-25 | Sidebar tài khoản + Xe của tôi + Lịch sử giao dịch                                                                                | F-40, F-41     | M       | C       |
| T-26 | Đăng ký lái thử                                                                                                                   | F-21           | M       | C       |
| T-27 | Đặt lịch dịch vụ (cây dịch vụ 2 cấp)                                                                                              | F-22           | M       | C       |
| T-28 | Seed địa điểm (34 tỉnh, khoảng 200 điểm) + `GET /locations` + trang bản đồ                                                        | F-23           | M       | C       |
| T-29 | Thông tin cá nhân + email marketing                                                                                               | F-42           | M       | C       |
| T-30 | Yêu cầu hỗ trợ                                                                                                                    | F-43           | S       | C       |
| T-31 | `/leads`, `/contact`, `/newsletter` + đổi 2 Server Action cũ sang gọi API                                                         | F-04, F-44     | S       | A       |
| T-32 | Admin tối giản                                                                                                                    | F-50           | C       | C       |
| T-33 | Chatbot FAQ                                                                                                                       | F-60           | C       | —       |
| T-34 | QA theo checklist nghiệm thu, Lighthouse, README, demo script                                                                     | §10, NF-02     | M       | Cả team |
| T-35 | Khung `backend/`: config, DB, lỗi chuẩn, kiểm tra `Origin`, rate-limit, security, health, Dockerfile; `src/lib/api` + rewrite dev | §6.1–6.6, §6.9 | M       | C       |
| T-36 | Deploy service `api`: compose, Caddy `/api/v1`, workflow image `-api` + job CI backend, `deploy.sh` chạy Alembic + seed           | §6.10, §6.11   | M       | A       |
| T-37 | pytest: pricing, trạng thái đơn, quyền sở hữu, API test với Postgres                                                              | §6.12          | S       | C       |

## 8. Quy trình làm việc

- Branch `feat/T-xx-ten-ngan` → PR nhỏ (dưới 400 dòng) → 1 người review (A review B và C, B review A) → squash merge.
- `main` luôn build được; PR phải pass CI.
- Sync 15 phút ở mỗi mốc (M0–M3); dùng một kênh chat chung để báo chặn ngay.
- Commit message dạng `feat(F-20): ...` để truy vết về spec.

## 9. Definition of Done

- Đúng spec của mã `F-xx` tương ứng; khớp layout gốc ở 375 / 768 / 1440.
- Có đủ vi + en; không còn chuỗi hardcode.
- Form kiểm tra nhẹ ở client, API validate bằng Pydantic và trả lỗi theo trường (SPEC §6.6); có trạng thái loading / lỗi / rỗng.
- Endpoint mới có pytest cho trường hợp chính và trường hợp không có quyền; `ruff` sạch.
- Pass CI; đã kiểm tra trên staging.

## 10. Rủi ro

| Rủi ro                                                                         | Xác suất | Phương án                                                                                                                      |
| ------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Không có model 3D VinFast hợp lệ                                               | Cao      | Model xe điện tương tự (CC) đổi màu + ghi chú; hoặc 360° bằng chuỗi ảnh                                                        |
| 3D nặng trên mobile                                                            | TB       | Draco, texture 1K, lazy-load, fallback ảnh tĩnh (F-30)                                                                         |
| Luồng đặt cọc nhiều trạng thái, dễ lỗi                                         | TB       | C làm sớm nhất; A/B test chéo từ M2                                                                                            |
| Mega menu tốn thời gian                                                        | TB       | Dữ liệu menu sinh từ `models.json`; làm desktop trước                                                                          |
| Lỗi hạ tầng VPS                                                                | Thấp     | Deploy từ M0; Render làm dự phòng                                                                                              |
| Build Next lỗi vì trang gọi API lúc prerender / đọc `cookies()` ngoài Suspense | TB       | Trang công khai chỉ đọc `data/catalog`; phần theo người dùng bọc `<Suspense>`; CI build không có API nên lỗi lộ ngay trong PR  |
| Migrate production hỏng dữ liệu                                                | Thấp     | Chỉ `alembic upgrade head`, đọc lại file autogenerate; `pg_dump` trước khi deploy có migration mới; migrate lỗi thì giữ bản cũ |
| Lệch dữ liệu giữa Next và API (type, mã lỗi, công thức giá)                    | TB       | Type sinh từ OpenAPI; danh mục chung `data/catalog`; giá trong đơn luôn do API tính; mã lỗi kiểm bằng `i18n:check`             |
| Service `api` không chạy được trên VPS kịp giờ                                 | TB       | Làm T-36 ngay sau B1 (mốc BE1); quá BE1 thì lùi về backend trong Next.js (§6.4)                                                |
| Backend nhiều việc hơn thời gian còn lại                                       | Cao      | Theo thứ tự cắt ở §6.4; A nhận T-36, T-31 và giao diện tài khoản                                                               |
| Hết giờ                                                                        | Cao      | Thứ tự cắt ở §5                                                                                                                |
