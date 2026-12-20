#!/usr/bin/env bash
# Chạy trên VPS trong /opt/vinfast (workflow deploy gọi qua SSH, cũng chạy tay được):
#   APP_IMAGE=ghcr.io/taitran04work/vinfast-web:<sha> API_IMAGE=ghcr.io/taitran04work/vinfast-api:<sha> ./deploy.sh
# Các bước: kéo image mới -> migrate + seed bằng image API mới -> đổi app và api -> đợi health check của cả hai.
#   - Migrate/seed lỗi: dừng ngay, container cũ vẫn chạy (chưa đổi gì).
#   - Health check lỗi: quay về image cũ. Migration không tự lùi: viết migration chỉ thêm, không xoá (SPEC §6.10).
# Thành công thì ghi APP_IMAGE, API_IMAGE vào .env để các lệnh `docker compose ...` gõ tay sau đó biết image đang chạy.
set -euo pipefail
cd "$(dirname "$0")"

# Giữ image mới trong biến riêng: .env có thể chứa APP_IMAGE/API_IMAGE cũ và sẽ ghi đè khi source
NEW_APP_IMAGE=${APP_IMAGE:?Cần APP_IMAGE}
NEW_API_IMAGE=${API_IMAGE:?Cần API_IMAGE}
set -a; . ./.env; set +a
PREVIOUS_APP_IMAGE=${APP_IMAGE:-}
PREVIOUS_API_IMAGE=${API_IMAGE:-}
export APP_IMAGE=$NEW_APP_IMAGE API_IMAGE=$NEW_API_IMAGE

PROFILE_ARGS=()
# USE_CADDY lấy từ .env: true thì bật Caddy của dự án giữ 80/443 và lo HTTPS
[ "${USE_CADDY:-false}" = "true" ] && PROFILE_ARGS=(--profile caddy)

# Image từ registry (vd. ghcr.io/...) thì kéo về; image build tay nạp bằng docker load thì đã có sẵn
for image in "$APP_IMAGE" "$API_IMAGE"; do
  case "$image" in
    *.*/*) echo "==> Kéo $image"; docker pull -q "$image" ;;
    *) docker image inspect "$image" >/dev/null || { echo "!! Không có image $image trên máy" >&2; exit 1; } ;;
  esac
done

echo "==> Khởi động db"
docker compose up -d --wait db

# Chạy bằng image API mới trong container dùng một lần (--rm), trước khi đổi bất cứ container nào
echo "==> Migrate database (alembic upgrade head)"
docker compose run --rm --no-deps api alembic upgrade head
echo "==> Seed danh mục, voucher, tài khoản demo (upsert, chạy lại không nhân đôi)"
docker compose run --rm --no-deps api python -m app.seed

echo "==> Đổi app và api sang image mới"
docker compose "${PROFILE_ARGS[@]}" up -d --remove-orphans

# Caddy không tự đọc lại Caddyfile khi file đổi. Tạo lại container khi nội dung khác lần áp dụng trước
# (chứng chỉ nằm trong volume caddy-data nên không phải xin lại; gián đoạn khoảng 1 giây).
if [ "${USE_CADDY:-false}" = "true" ]; then
  caddy_sum=$(sha256sum Caddyfile | cut -d' ' -f1)
  if [ "$caddy_sum" != "$(cat .caddyfile.sha256 2>/dev/null || true)" ]; then
    echo "==> Caddyfile đã đổi: tạo lại container caddy"
    docker compose "${PROFILE_ARGS[@]}" up -d --no-deps --force-recreate caddy
    echo "$caddy_sum" >.caddyfile.sha256
  fi
fi

app_ok() { curl -fs "http://127.0.0.1:${APP_PORT:-3100}/api/health" >/dev/null; }
# API không publish cổng: hỏi từ trong container (image API có sẵn Python, không có curl)
api_ok() {
  docker compose exec -T api python -c \
    "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=3)" \
    >/dev/null 2>&1
}

echo "==> Đợi health check của app (/api/health) và api (/api/v1/health)"
for i in $(seq 1 30); do
  # Lỗi kết nối ở mấy giây đầu là bình thường (container còn đang khởi động)
  if app_ok && api_ok; then
    # Ghi image đang chạy vào .env (xoá dòng cũ rồi thêm dòng mới)
    sed -i '/^APP_IMAGE=/d; /^API_IMAGE=/d' .env
    printf 'APP_IMAGE=%s\nAPI_IMAGE=%s\n' "$APP_IMAGE" "$API_IMAGE" >>.env
    echo "$(date -Is) $APP_IMAGE $API_IMAGE" >>.deploy-history
    echo "==> OK app: $(curl -fsS "http://127.0.0.1:${APP_PORT:-3100}/api/health")"
    echo "==> OK api: $(docker compose exec -T api python -c \
      "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health').read().decode())")"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 2
done

echo "!! Health check thất bại sau 60 giây" >&2
docker compose logs --tail 50 app api >&2 || true
if [ -n "$PREVIOUS_APP_IMAGE" ] && [ "$PREVIOUS_APP_IMAGE" != "$APP_IMAGE" ]; then
  echo "==> Quay app về $PREVIOUS_APP_IMAGE" >&2
  APP_IMAGE=$PREVIOUS_APP_IMAGE docker compose "${PROFILE_ARGS[@]}" up -d --no-deps app
fi
if [ -n "$PREVIOUS_API_IMAGE" ] && [ "$PREVIOUS_API_IMAGE" != "$API_IMAGE" ]; then
  echo "==> Quay api về $PREVIOUS_API_IMAGE" >&2
  API_IMAGE=$PREVIOUS_API_IMAGE docker compose "${PROFILE_ARGS[@]}" up -d --no-deps api
fi
exit 1
