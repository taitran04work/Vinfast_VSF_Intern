# syntax=docker/dockerfile:1
# Image production của API (SPEC §6.10). Build context là GỐC repo, để sau này chép được data/catalog:
#   docker build -f backend/Dockerfile -t vinfast-api .
#   docker run -p 8000:8000 --env-file backend/.env vinfast-api
# File bỏ qua khi build: backend/Dockerfile.dockerignore (không dùng .dockerignore ở gốc, vốn dành cho Next.js).

FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.11.16 /uv /usr/local/bin/uv

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH=/opt/venv/bin:$PATH
WORKDIR /app

# 1) Cài dependencies theo uv.lock (cache riêng, chỉ chạy lại khi lockfile đổi)
COPY backend/pyproject.toml backend/uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --frozen --no-dev --no-install-project

# 2) Mã nguồn, migration và danh mục dùng chung với Next.js (seed đọc từ đây)
COPY backend/alembic.ini ./
COPY backend/alembic ./alembic
COPY backend/app ./app
COPY data/catalog ./data/catalog

ARG GIT_SHA=dev
LABEL org.opencontainers.image.source="https://github.com/taitran04work/Vinfast_VSF_Intern"
ENV GIT_SHA=$GIT_SHA \
    ENV=production \
    UPLOAD_DIR=/data/uploads \
    CATALOG_DIR=/app/data/catalog \
    # Uvicorn chỉ tin X-Forwarded-For từ các IP này. Container api không publish cổng, chỉ Caddy và app
    # (cùng mạng Docker) gọi được, nên "*" là chấp nhận được; có IP cố định của Caddy thì thay vào.
    FORWARDED_ALLOW_IPS="*"

RUN useradd --system --uid 10001 --no-create-home api \
    && mkdir -p /data/uploads && chown api /data/uploads
USER api

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request,sys; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=4)" || exit 1
# 1 worker: rate-limit nằm trong bộ nhớ process (SPEC §6.9)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--workers", "1"]
