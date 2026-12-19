#!/usr/bin/env bash
# Chạy trên VPS trong /opt/vinfast (workflow deploy gọi qua SSH, cũng chạy tay được):
#   APP_IMAGE=ghcr.io/taitran04work/vinfast-web:<sha> ./deploy.sh
# Kéo image mới, (T-20) chạy migrate/seed, khởi động lại app, đợi health check; lỗi thì quay về image cũ.
# Thành công thì ghi APP_IMAGE vào .env để các lệnh `docker compose ...` gõ tay sau đó biết image đang chạy.
set -euo pipefail
cd "$(dirname "$0")"

# Giữ image mới trong biến riêng: .env có thể chứa APP_IMAGE cũ và sẽ ghi đè khi source
NEW_IMAGE=${APP_IMAGE:?Cần APP_IMAGE}
set -a; . ./.env; set +a
PREVIOUS_IMAGE=${APP_IMAGE:-}
[ "$PREVIOUS_IMAGE" = "$NEW_IMAGE" ] && PREVIOUS_IMAGE=""
export APP_IMAGE=$NEW_IMAGE

PROFILE_ARGS=()
# USE_CADDY lấy từ .env: true thì bật Caddy của dự án giữ 80/443 và lo HTTPS
[ "${USE_CADDY:-false}" = "true" ] && PROFILE_ARGS=(--profile caddy)

# Image từ registry (vd. ghcr.io/...) thì kéo về; image build tay nạp bằng docker load thì đã có sẵn
case "$APP_IMAGE" in
  *.*/*)
    echo "==> Kéo $APP_IMAGE"
    docker compose "${PROFILE_ARGS[@]}" pull
    ;;
  *) docker image inspect "$APP_IMAGE" >/dev/null || { echo "!! Không có image $APP_IMAGE trên máy" >&2; exit 1; } ;;
esac

echo "==> Khởi động db"
docker compose up -d --wait db

# TODO T-20: khi có Prisma, chạy migrate trước khi đổi app, vd.
#   docker compose run --rm --entrypoint "npx prisma migrate deploy" app
# Seed chỉ chạy tay lần đầu: docker compose run --rm --entrypoint "npx prisma db seed" app

echo "==> Đổi app sang image mới"
docker compose "${PROFILE_ARGS[@]}" up -d --remove-orphans

echo "==> Đợi /api/health"
for i in $(seq 1 30); do
  # -s: không in lỗi trong lúc app còn đang khởi động (Connection reset là bình thường ở giây đầu)
  if curl -fs "http://127.0.0.1:${APP_PORT:-3100}/api/health" >/dev/null; then
    # Ghi image đang chạy vào .env (xoá dòng cũ rồi thêm dòng mới)
    sed -i '/^APP_IMAGE=/d' .env
    echo "APP_IMAGE=$APP_IMAGE" >>.env
    echo "$(date -Is) $APP_IMAGE" >>.deploy-history
    echo "==> OK: $(curl -fsS "http://127.0.0.1:${APP_PORT:-3100}/api/health")"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 2
done

echo "!! Health check thất bại sau 60 giây" >&2
docker compose logs --tail 50 app >&2 || true
if [ -n "$PREVIOUS_IMAGE" ]; then
  echo "==> Quay về $PREVIOUS_IMAGE" >&2
  APP_IMAGE=$PREVIOUS_IMAGE docker compose "${PROFILE_ARGS[@]}" up -d
fi
exit 1
