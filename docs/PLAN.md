# VinFast Web Clone 3D — Kế hoạch thực thi

> v1.0 · 19/12/2026 · Dựa trên [SPEC.md](SPEC.md) (mã `F-xx` / `NF-xx` tham chiếu spec)
> Team 3 người (A, B, C) · Deadline **T2 21/12/2026**. Giả định demo lúc **12:00 T2**; nếu khác thì dời các mốc tương ứng.

---

## 1. Nguyên tắc ra quyết định

1. **Demo end-to-end trước, độ giống sau.** Cuối CN phải chạy hết 8 tiêu chí nghiệm thu (SPEC §10), dù UI chưa hoàn hảo.
2. **Cắt phạm vi theo M → S → C.** Chỉ làm S/C khi M của người đó đã xong.
3. **Deploy sớm, deploy liên tục.** Mỗi lần merge vào `main` thì staging tự deploy.
4. **Dữ liệu là code.** Xe, giá, phí, địa điểm đều là JSON seed trong repo, không dựng CMS.

## 2. Stack (chốt)

| Lớp           | Lựa chọn                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| App           | Next.js 16 App Router, TypeScript strict, Server Actions + Route Handlers                                              |
| UI            | Tailwind CSS (token từ site gốc: Mulish, `#1464F4`, `#3C3C3C`, radius 3px), shadcn/ui, Embla Carousel, Framer Motion   |
| 3D            | React Three Fiber, drei (`useGLTF`, `Environment`, `ContactShadows`, `Html`, `CameraControls`), gltf-transform (Draco) |
| i18n          | next-intl, route `/vi` `/en`                                                                                           |
| Data          | PostgreSQL + Prisma; seed từ `data/*.json`                                                                             |
| Auth          | Auth.js v5 Credentials + bcrypt, session JWT `httpOnly`                                                                |
| Form          | React Hook Form + Zod (schema dùng chung client/server)                                                                |
| Bản đồ        | react-leaflet + OSM + leaflet.markercluster                                                                            |
| Biểu đồ       | Recharts (so sánh nhiên liệu, trả góp)                                                                                 |
| Nội dung tĩnh | MDX (hậu mãi, pin, pháp lý, giới thiệu)                                                                                |
| Deploy        | Docker (multi-stage) → **Azure VPS** (Caddy, HTTPS tự động) — phương án chính; **Render** + Render Postgres — dự phòng |
| CI            | GitHub Actions: lint, typecheck, build; deploy qua SSH khi merge `main`                                                |

## 3. Cấu trúc repo

```
src/app/[locale]/(site)/...       # trang công khai (SPEC §2)
src/app/[locale]/(account)/tai-khoan/...
src/app/[locale]/admin/...
src/app/api/...                   # SPEC §6
src/components/{layout,ui,vehicle,three,booking,map,calculator,account}/
src/lib/{db,auth,i18n,pricing,validators,format}/
src/content/{vi,en}/*.mdx
messages/{vi,en}.json
data/{models,variants,colors,locations,provinces,fees,loans,vouchers}.json
prisma/schema.prisma, prisma/seed.ts
public/{images,models,brochures}/
```

## 4. Phân công theo spec

| Người                           | Phạm vi (mã spec)                                                                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A — Lead / Layout / Content** | Setup, CI/CD, design tokens, F-01 Header + mega menu, F-02 Footer, F-05, F-06, F-10 Trang chủ, F-11 Danh sách, F-28 trang nội dung MDX, i18n (NF-04), SEO (NF-07), deploy  |
| **B — Sản phẩm + 3D**           | F-30 3D viewer, F-12 Chi tiết ô tô, F-13 So sánh nhiên liệu, F-14 Chi tiết xe máy, F-24 So sánh xe, F-25 Lăn bánh, F-26 Trả góp, F-27; thu thập asset ảnh và model         |
| **C — Backend + Luồng**         | Prisma schema + seed (SPEC §5), F-03 Auth, F-20 Đặt cọc + thanh toán giả lập, F-21 Lái thử, F-22 Dịch vụ, F-23 Bản đồ, F-40→F-44 Tài khoản, F-04 Lead form API, F-50 Admin |

Giao diện giữa các nhóm (chốt trong 2 giờ đầu):

- `lib/data.ts` (C viết): `getModels()`, `getModel(slug)`, `getLocations()`… A và B dùng hàm này, không đọc JSON trực tiếp.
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

## 6. Backlog (ticket)

| ID   | Ticket                                                                          | Spec        | Ưu tiên | Người   |
| ---- | ------------------------------------------------------------------------------- | ----------- | ------- | ------- |
| T-01 | Khởi tạo dự án, CI, Docker, docker-compose Postgres                             | —           | M       | A       |
| T-02 | Design tokens + bộ `components/ui`                                              | NF-06       | M       | A       |
| T-03 | next-intl + chuyển ngôn ngữ + định dạng tiền                                    | NF-04       | M       | A       |
| T-04 | Header + 4 mega menu + hamburger + mobile drawer                                | F-01        | M       | A       |
| T-05 | Footer + newsletter                                                             | F-02        | M       | A       |
| T-06 | Banner thực tập + `noindex`                                                     | F-06, NF-07 | M       | A       |
| T-07 | Trang chủ: hero, ô tô, xe máy, hậu mãi, reveal, hệ sinh thái, công cụ, phụ kiện | F-10        | M       | A       |
| T-08 | Danh sách ô tô / xe máy + quy trình mua online                                  | F-11        | M       | A       |
| T-09 | Trang nội dung MDX + pháp lý dạng accordion                                     | F-28        | S       | A       |
| T-10 | Deploy VPS (Caddy, env, migrate, seed) + workflow deploy                        | —           | M       | A       |
| T-11 | Thu thập asset ảnh/brochure; model 3D + license + nén                           | §8          | M       | B       |
| T-12 | `VehicleViewer`: orbit, đổi màu, HDRI, shadow, loading, fallback                | F-30        | M       | B       |
| T-13 | Hotspot + camera fly-to + chế độ nội thất                                       | F-30        | M       | B       |
| T-14 | Template trang chi tiết ô tô (tab dính, màu/phiên bản, specs, FAQ, CTA dính)    | F-12        | M       | B       |
| T-15 | So sánh chi phí nhiên liệu + biểu đồ                                            | F-13        | S       | B       |
| T-16 | Trang chi tiết xe máy                                                           | F-14        | M       | B       |
| T-17 | So sánh xe                                                                      | F-24        | S       | B       |
| T-18 | Dự toán lăn bánh (fee config theo tỉnh)                                         | F-25        | S       | B       |
| T-19 | Dự toán trả góp + bảng trả hàng tháng                                           | F-26        | S       | B       |
| T-20 | Prisma schema + seed toàn bộ `data/*.json` + `lib/data.ts`                      | §5          | M       | C       |
| T-21 | Auth: đăng ký, đăng nhập, quên/đổi mật khẩu, modal                              | F-03        | M       | C       |
| T-22 | Đặt cọc bước 1 (state lưu trong URL + localStorage)                             | F-20        | M       | C       |
| T-23 | Đặt cọc bước 2 + voucher + chọn showroom + chặn khi chưa đăng nhập              | F-20        | M       | C       |
| T-24 | Đặt cọc bước 3 + cổng thanh toán giả lập + trang kết quả                        | F-20        | M       | C       |
| T-25 | Sidebar tài khoản + Xe của tôi + Lịch sử giao dịch                              | F-40, F-41  | M       | C       |
| T-26 | Đăng ký lái thử                                                                 | F-21        | M       | C       |
| T-27 | Đặt lịch dịch vụ (cây dịch vụ 2 cấp)                                            | F-22        | M       | C       |
| T-28 | Seed địa điểm (34 tỉnh, khoảng 200 điểm) + trang bản đồ                         | F-23        | M       | C       |
| T-29 | Thông tin cá nhân + email marketing                                             | F-42        | M       | C       |
| T-30 | Yêu cầu hỗ trợ                                                                  | F-43        | S       | C       |
| T-31 | Lead form API + Liên hệ                                                         | F-04, F-44  | S       | C       |
| T-32 | Admin tối giản                                                                  | F-50        | C       | C       |
| T-33 | Chatbot FAQ                                                                     | F-60        | C       | —       |
| T-34 | QA theo checklist nghiệm thu, Lighthouse, README, demo script                   | §10, NF-02  | M       | Cả team |

## 7. Quy trình làm việc

- Branch `feat/T-xx-ten-ngan` → PR nhỏ (dưới 400 dòng) → 1 người review (A review B và C, B review A) → squash merge.
- `main` luôn build được; PR phải pass CI.
- Sync 15 phút ở mỗi mốc (M0–M3); dùng một kênh chat chung để báo chặn ngay.
- Commit message dạng `feat(F-20): ...` để truy vết về spec.

## 8. Definition of Done

- Đúng spec của mã `F-xx` tương ứng; khớp layout gốc ở 375 / 768 / 1440.
- Có đủ vi + en; không còn chuỗi hardcode.
- Form validate bằng Zod ở cả 2 phía; có trạng thái loading / lỗi / rỗng.
- Pass CI; đã kiểm tra trên staging.

## 9. Rủi ro

| Rủi ro                                 | Xác suất | Phương án                                                               |
| -------------------------------------- | -------- | ----------------------------------------------------------------------- |
| Không có model 3D VinFast hợp lệ       | Cao      | Model xe điện tương tự (CC) đổi màu + ghi chú; hoặc 360° bằng chuỗi ảnh |
| 3D nặng trên mobile                    | TB       | Draco, texture 1K, lazy-load, fallback ảnh tĩnh (F-30)                  |
| Luồng đặt cọc nhiều trạng thái, dễ lỗi | TB       | C làm sớm nhất; A/B test chéo từ M2                                     |
| Mega menu tốn thời gian                | TB       | Dữ liệu menu sinh từ `models.json`; làm desktop trước                   |
| Lỗi hạ tầng VPS                        | Thấp     | Deploy từ M0; Render làm dự phòng                                       |
| Hết giờ                                | Cao      | Thứ tự cắt ở §5                                                         |
