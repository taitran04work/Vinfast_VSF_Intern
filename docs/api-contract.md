# VinFast – API contract

Nguồn sự thật chung giữa `client/` và `server/`. Đổi gì ở đây thì đổi cả hai phía.

- Base URL dev: `http://localhost:5080` (client gọi qua Vite proxy `/api`, `/health`)
- JSON camelCase, enum serialize dạng **string**
- Tiền tệ: `long`, đơn vị VNĐ, giá đã gồm VAT
- Lỗi: `application/problem+json` (ProblemDetails / ValidationProblemDetails), thông điệp tiếng Việt.
  Lỗi validate: `errors` là object `{ "<tênTrườngCamelCase>": ["thông điệp", ...] }`.

## Kiểu dữ liệu

```ts
type CarType = 'SUV' | 'Mini' | 'MPV'
type PaintFinish = 'Gloss' | 'Metallic' | 'Matte'
type BatteryOption = 'Rent' | 'Buy'          // Thuê pin | Mua pin
type RegistrationType = 'TestDrive' | 'Deposit'
type ImageKind = 'Exterior' | 'Interior' | 'Detail'

interface CarSummary {
  id: number
  slug: string
  name: string            // "VinFast VF 8"
  type: CarType
  tagline: string
  priceFrom: number       // giá phiên bản rẻ nhất, thuê pin
  rangeKm: number         // tầm đi lớn nhất trong các phiên bản
  seats: number
  heroImage: string       // /images/cars/{slug}/hero.webp  (21:9)
  cardImage: string       // /images/cars/{slug}/card.webp  (4:3)
}

interface CarVersion {
  id: number
  name: string            // "Eco" | "Plus" | "Tiêu chuẩn"
  price: number           // giá xe khi THUÊ pin
  batteryPrice: number    // cộng thêm khi MUA pin
  batteryRentalMonthly: number
  rangeKm: number
  powerKw: number
  torqueNm: number
  acceleration: number    // giây 0–100 km/h, vd 5.6
  features: string[]
}

interface CarColor {
  id: number
  name: string
  hex: string             // "#1464F4"
  accentHex: string | null // màu mui/điểm nhấn (xe hai tông), null = cùng màu thân
  finish: PaintFinish
  surcharge: number       // 0 = miễn phí
}

interface CarSpec { group: string; label: string; value: string }   // đã sort theo sortOrder
interface CarImage { url: string; alt: string; kind: ImageKind }    // đã sort theo sortOrder

interface CarDetail extends CarSummary {
  description: string
  modelUrl: string            // "/models/vf-concept.glb"
  bodyMaterialName: string    // material thân xe trong .glb, đổi màu theo hex
  accentMaterialName: string  // material mui/điểm nhấn, đổi theo accentHex ?? hex
  depositAmount: number
  versions: CarVersion[]
  colors: CarColor[]
  specs: CarSpec[]
  images: CarImage[]
}

interface Quote {
  carName: string
  versionName: string
  colorName: string
  batteryOption: BatteryOption
  basePrice: number          // version.price
  colorSurcharge: number
  batteryPrice: number       // = version.batteryPrice nếu Buy, 0 nếu Rent
  total: number              // basePrice + colorSurcharge + batteryPrice
  monthlyBatteryFee: number  // = version.batteryRentalMonthly nếu Rent, 0 nếu Buy
  depositAmount: number
  currency: 'VND'
}
```

## Endpoints

| Method | Path | Mô tả |
|---|---|---|
| GET | `/api/cars?type=SUV` | `CarSummary[]`, `type` tuỳ chọn (không phân biệt hoa thường; giá trị lạ → 400) |
| GET | `/api/cars/{slug}` | `CarDetail` hoặc 404 |
| POST | `/api/quotes` | body `{ slug, versionId, colorId, batteryOption }` → `Quote`. Xe không tồn tại → 404; version/color không thuộc xe → 400 |
| POST | `/api/registrations` | tạo đăng ký, xem dưới. Rate-limited |
| GET | `/api/registrations?page=1&pageSize=20` | admin, header `X-Api-Key`. Sai/thiếu key → 401 |
| GET | `/health` | health check (kèm kiểm tra DB) |

### POST /api/registrations

```ts
interface CreateRegistrationRequest {
  type: RegistrationType
  fullName: string          // 2–100 ký tự
  phone: string             // ^(0|\+84)(3|5|7|8|9)\d{8}$
  email: string
  province: string          // 1 trong 34 tỉnh/thành (danh sách chung ở cả 2 phía)
  carSlug: string
  preferredDate: string     // "yyyy-MM-dd", từ hôm nay đến +90 ngày
  note?: string | null      // ≤ 500 ký tự
  versionId?: number | null // bắt buộc khi Deposit
  colorId?: number | null   // bắt buộc khi Deposit
  batteryOption?: BatteryOption | null // bắt buộc khi Deposit
  idempotencyKey: string    // GUID client sinh cho mỗi lần mở form → chống submit trùng
}

interface RegistrationResult {
  code: string              // "VF-20261219-0012" (đếm tăng trong ngày, theo giờ VN)
  type: RegistrationType
  carName: string
  preferredDate: string
  quote: Quote | null       // server TỰ TÍNH với Deposit, null với TestDrive
  createdAt: string         // ISO 8601 UTC
}
```

- 201 Created khi tạo mới. Gửi lại cùng `idempotencyKey` → 200 với **cùng** kết quả, không tạo bản ghi mới.
- Client không bao giờ gửi giá; server tính lại bằng cùng logic với `/api/quotes`.

### GET /api/registrations (admin)

```ts
interface RegistrationListItem {
  id: number; code: string; type: RegistrationType; fullName: string; phone: string; email: string
  province: string; carName: string; versionName: string | null; colorName: string | null
  batteryOption: BatteryOption | null; total: number | null; preferredDate: string; note: string | null; createdAt: string
}
interface PagedResult<T> { items: T[]; page: number; pageSize: number; totalCount: number; totalPages: number }
```

## Danh sách 34 tỉnh/thành (từ 01/07/2025)

Hà Nội, TP. Hồ Chí Minh, Hải Phòng, Đà Nẵng, Cần Thơ, Huế, An Giang, Bắc Ninh, Cà Mau, Cao Bằng, Đắk Lắk, Điện Biên, Đồng Nai, Đồng Tháp, Gia Lai, Hà Tĩnh, Hưng Yên, Khánh Hòa, Lai Châu, Lâm Đồng, Lạng Sơn, Lào Cai, Nghệ An, Ninh Bình, Phú Thọ, Quảng Ngãi, Quảng Ninh, Quảng Trị, Sơn La, Tây Ninh, Thái Nguyên, Thanh Hóa, Tuyên Quang, Vĩnh Long

## Dữ liệu seed (7 xe – giá tham khảo, dữ liệu minh hoạ)

Tất cả dùng `modelUrl = "/models/vf-concept.glb"`, `bodyMaterialName = "Paint 1"`, `accentMaterialName = "Paint 2"`.
Ảnh mỗi xe: `hero.webp`, `card.webp` và gallery theo thứ tự:
`exterior-front.webp` (Exterior), `exterior-side.webp` (Exterior), `exterior-rear.webp` (Exterior), `interior.webp` (Interior), `detail-wheel.webp` (Detail), `detail-light.webp` (Detail) trong `/images/cars/{slug}/`.

| slug | name | type | seats | deposit | tagline |
|---|---|---|---|---|---|
| vf-3 | VinFast VF 3 | Mini | 4 | 15.000.000 | Mini eSUV cá tính cho phố thị |
| vf-5 | VinFast VF 5 | SUV | 5 | 20.000.000 | SUV điện hạng A trẻ trung, linh hoạt |
| vf-6 | VinFast VF 6 | SUV | 5 | 30.000.000 | SUV điện hạng B thông minh, rộng rãi |
| vf-7 | VinFast VF 7 | SUV | 5 | 30.000.000 | SUV hạng C thiết kế vũ trụ, cảm hứng thể thao |
| vf-8 | VinFast VF 8 | SUV | 5 | 50.000.000 | SUV hạng D sang trọng, công nghệ dẫn đầu |
| vf-9 | VinFast VF 9 | SUV | 7 | 50.000.000 | SUV hạng E đầu bảng, 7 chỗ đẳng cấp |
| limo-green | VinFast Limo Green | MPV | 7 | 30.000.000 | MPV điện 7 chỗ cho gia đình và dịch vụ |

Phiên bản (name: price / batteryPrice / rental / range km / kW / Nm / 0–100 s):

| xe | phiên bản 1 | phiên bản 2 |
|---|---|---|
| VF 3 | Tiêu chuẩn: 240.000.000 / 62.000.000 / 900.000 / 210 / 32 / 110 / 14.0 | Plus: 269.000.000 / 62.000.000 / 900.000 / 215 / 32 / 110 / 13.5 |
| VF 5 | Tiêu chuẩn: 458.000.000 / 90.000.000 / 1.600.000 / 326 / 100 / 135 / 10.9 | Plus: 499.000.000 / 90.000.000 / 1.600.000 / 326 / 100 / 135 / 10.9 |
| VF 6 | Eco: 675.000.000 / 120.000.000 / 2.300.000 / 480 / 130 / 250 / 9.0 | Plus: 745.000.000 / 120.000.000 / 2.300.000 / 460 / 150 / 310 / 8.9 |
| VF 7 | Eco: 799.000.000 / 150.000.000 / 2.700.000 / 450 / 130 / 250 / 9.5 | Plus: 949.000.000 / 150.000.000 / 2.700.000 / 431 / 260 / 500 / 5.8 |
| VF 8 | Eco: 1.019.000.000 / 200.000.000 / 3.400.000 / 471 / 260 / 500 / 5.9 | Plus: 1.199.000.000 / 200.000.000 / 3.400.000 / 457 / 300 / 620 / 5.5 |
| VF 9 | Eco: 1.499.000.000 / 300.000.000 / 4.900.000 / 626 / 300 / 620 / 6.5 | Plus: 1.699.000.000 / 300.000.000 / 4.900.000 / 602 / 300 / 620 / 6.5 |
| Limo Green | Tiêu chuẩn: 749.000.000 / 140.000.000 / 2.500.000 / 450 / 150 / 280 / 10.0 | Plus: 799.000.000 / 140.000.000 / 2.500.000 / 450 / 150 / 280 / 10.0 |

Màu (name / hex / accentHex / finish / surcharge). Viết tắt: TB = Trắng Brahminy #F2F2EF Gloss 0 · ĐJ = Đen Jet Black #0E0F11 Metallic 0 · XN = Xám Neptune #5C6168 Metallic 0 · BD = Bạc Desat #B9BCC0 Metallic 0

- **VF 3**: Vàng Summer #F2C230 – Gloss 0 · Hồng Rose #E8A3B5 – Gloss 0 · Xanh Sky #8EC9E8 – Gloss 0 · TB · Đỏ Crimson #B3172A – Gloss 0 · Xanh VinFast #1464F4 / mui #F2F2EF – Gloss 8.000.000
- **VF 5**: TB · ĐJ · XN · BD · Xanh Urban Mint #8FD3C1 – Gloss 8.000.000 · Vàng Summer #F2C230 / mui #0E0F11 – Gloss 12.000.000
- **VF 6**: TB · ĐJ · XN · Xanh Deep Ocean #1C3557 – Metallic 12.000.000 · Đỏ Crimson #9E1B24 – Metallic 12.000.000 · Bạc Desat #B9BCC0 / mui #0E0F11 – Metallic 15.000.000
- **VF 7**: TB · ĐJ · Xám Zenith #3D4147 – Metallic 0 · Xanh VinFast #1464F4 – Metallic 12.000.000 · Đỏ Crimson #9E1B24 – Metallic 12.000.000 · Xám Satin Nhám #4A4D52 – Matte 20.000.000
- **VF 8**: TB · ĐJ · XN · BD · Xanh Deep Ocean #1C3557 – Metallic 12.000.000 · Đỏ Crimson #9E1B24 – Metallic 12.000.000
- **VF 9**: TB · ĐJ · XN · Xanh Deep Ocean #1C3557 – Metallic 15.000.000 · Nâu Đồng #6B4A3A – Metallic 15.000.000 · Bạc Desat #B9BCC0 / mui #0E0F11 – Metallic 20.000.000
- **Limo Green**: Xanh Green Mint #5FBFA0 – Gloss 0 · TB · XN · ĐJ · BD · Xanh VinFast #1464F4 – Metallic 8.000.000
