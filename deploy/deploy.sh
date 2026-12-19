#!/usr/bin/env bash
# Chạy trên VPS trong /opt/vinfast (workflow deploy gọi qua SSH, cũng chạy tay được):
#   APP_IMAGE=ghcr.io/taitran04work/vinfast-web:<sha> ./deploy.sh
# Kéo image mới, (T-20) chạy migrate/seed, khởi động lại app, đợi health check; lỗi thì quay về image cũ.
set -euo pipefail
cd "$(dirname "$0")"

: "${APP_IMAGE:?Cần APP_IMAGE}"
set -a; . ./.env; set +a
PROFILE_ARGS=()
# Chỉ bật Caddy khi được yêu cầu (VPS không có web server khác giữ 80/443)
[ "${USE_CADDY:-false}" = "true" ] && PROFILE_ARGS=(--profile caddy)

PREVIOUS_IMAGE=$(grep -s '^APP_IMAGE=' .deployed | cut -d= -f2- || true)

echo "==> Kéo $APP_IMAGE"
APP_IMAGE=$APP_IMAGE docker compose "${PROFILE_ARGS[@]}" pull app

echo "==> Khởi động db"
APP_IMAGE=$APP_IMAGE docker compose up -d --wait db

# TODO T-20: khi có Prisma, chạy migrate trước khi đổi app, vd.
#   APP_IMAGE=$APP_IMAGE docker compose run --rm --entrypoint "npx prisma migrate deploy" app
# Seed chỉ chạy tay lần đầu: docker compose run --rm --entrypoint "npx prisma db seed" app

echo "==> Đổi app sang image mới"
APP_IMAGE=$APP_IMAGE docker compose "${PROFILE_ARGS[@]}" up -d --remove-orphans

echo "==> Đợi /api/health"
for i in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${APP_PORT:-3100}/api/health" >/dev/null; then
    echo "APP_IMAGE=$APP_IMAGE" >.deployed
    echo "==> OK: $(curl -fsS "http://127.0.0.1:${APP_PORT:-3100}/api/health")"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 2
done

echo "!! Health check thất bại" >&2
docker compose logs --tail 50 app >&2 || true
if [ -n "$PREVIOUS_IMAGE" ]; then
  echo "==> Quay về $PREVIOUS_IMAGE" >&2
  APP_IMAGE=$PREVIOUS_IMAGE docker compose "${PROFILE_ARGS[@]}" up -d
fi
exit 1
