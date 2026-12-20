#!/usr/bin/env bash
# Chuẩn bị VPS Ubuntu một lần: Docker + thư mục /opt/vinfast + file .env có mật khẩu ngẫu nhiên.
# Không đụng tới web server đang chạy. Chạy lại nhiều lần vẫn an toàn (giữ .env đã có).
#   scp deploy/bootstrap.sh vinfast-vps: && ssh vinfast-vps 'DOMAIN=vfast.japaneast.cloudapp.azure.com bash bootstrap.sh'
# Không truyền DOMAIN thì dùng <ip-gạch-ngang>.sslip.io.
set -euo pipefail

APP_DIR=/opt/vinfast

if ! command -v docker >/dev/null 2>&1; then
  echo "==> Cài Docker Engine + Compose plugin (repo chính thức của Docker)"
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl
  sudo install -m 0755 -d /etc/apt/keyrings
  sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  sudo chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" |
    sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo apt-get update -y
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
else
  echo "==> Docker đã có: $(docker --version)"
fi

if ! id -nG "$USER" | grep -qw docker; then
  echo "==> Thêm $USER vào nhóm docker (đăng nhập lại để có hiệu lực)"
  sudo usermod -aG docker "$USER"
fi

sudo mkdir -p "$APP_DIR"
sudo chown "$USER":"$USER" "$APP_DIR"

if [ ! -f "$APP_DIR/.env" ]; then
  echo "==> Tạo $APP_DIR/.env với mật khẩu ngẫu nhiên"
  if [ -z "${DOMAIN:-}" ]; then
    IP=$(curl -fsS https://api.ipify.org || hostname -I | awk '{print $1}')
    DOMAIN=${IP//./-}.sslip.io
  fi
  cat >"$APP_DIR/.env" <<ENV
POSTGRES_USER=vinfast
POSTGRES_PASSWORD=$(openssl rand -hex 24)
POSTGRES_DB=vinfast
AUTH_SECRET=$(openssl rand -base64 32)
# Mật khẩu tài khoản demo@example.com / admin@example.com do seed của API tạo (deploy.sh chạy seed mỗi lần deploy)
SEED_DEMO_PASSWORD=Demo1234
SEED_ADMIN_PASSWORD=$(openssl rand -base64 18)
DOMAIN=$DOMAIN
USE_CADDY=true
APP_PORT=3100
ENV
  chmod 600 "$APP_DIR/.env"
else
  echo "==> Giữ nguyên $APP_DIR/.env đã có"
fi

echo "==> Xong. Kiểm tra cổng 80/443 đang do ai giữ:"
sudo ss -ltnp '( sport = :80 or sport = :443 )' || true
