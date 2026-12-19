# Backend API (FastAPI)

Đặc tả: [docs/SPEC.md §6](../docs/SPEC.md#6-backend) · Kế hoạch: [docs/PLAN.md §6](../docs/PLAN.md#6-kế-hoạch-backend).

## Chạy local

```bash
docker compose up -d db                  # ở gốc repo: PostgreSQL cổng 5434
cd backend
cp .env.example .env
uv sync                                  # tự tải Python 3.12 nếu máy chưa có
uv run alembic upgrade head
uv run fastapi dev app/main.py           # http://localhost:8000/api/v1/docs
```

Song song chạy `npm run dev` ở gốc repo. Khi dev, Next.js chuyển `/api/v1/*` sang `localhost:8000`, nên trình duyệt chỉ gọi `http://localhost:3000/api/v1/...` (cùng origin, cookie hoạt động bình thường).

## Kiểm tra trước khi đẩy code

```bash
uv run ruff check . && uv run ruff format --check .
uv run pytest            # test cần DB tự bỏ qua nếu Postgres chưa chạy
```

## Cấu trúc

| Đường dẫn               | Nội dung                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `app/main.py`           | Tạo app, gắn router dưới `/api/v1`, middleware, xử lý lỗi                                                                          |
| `app/config.py`         | Biến môi trường (`ENV`, `DATABASE_URL`, `AUTH_SECRET`, `SITE_URL`, `UPLOAD_DIR`)                                                   |
| `app/db.py`             | Engine SQLAlchemy, dependency `get_db`                                                                                             |
| `app/errors.py`         | `ApiError` và định dạng lỗi `{ error: { code, message, fields } }`                                                                 |
| `app/middleware.py`     | Request id + log JSON; chặn request ghi sai `Origin` (403) hoặc sai kiểu body (415)                                                |
| `app/ratelimit.py`      | `rate_limit(scope, limit, window)` (dependency) và `enforce(key, …)`                                                               |
| `app/security.py`       | bcrypt, JWT phiên, cookie `vf_session`, token đặt lại mật khẩu                                                                     |
| `app/schemas/common.py` | `ApiModel` (camelCase, cấm trường thừa) và kiểu `Phone`, `Email`, `IdNumber`, `LicensePlate`, `TaxCode`, `Password`, `BookingDate` |
| `app/models/`           | Bảng SQLAlchemy (thêm ở T-20)                                                                                                      |
| `app/routers/`          | Endpoint theo nhóm                                                                                                                 |
| `alembic/`              | Migration                                                                                                                          |

## Quy ước

- Mỗi endpoint: schema vào (`ApiModel`) → dependency (quyền, rate-limit) → service → `response_model` ra. Không trả object ORM.
- Lỗi nghiệp vụ: `raise ApiError(409, "voucherExhausted", "…")`. Mã lỗi mới phải có bản dịch trong `messages/{vi,en}.json` của Next.
- Đổi model: `uv run alembic revision --autogenerate -m "ten"`, đọc lại file sinh ra rồi mới commit.
