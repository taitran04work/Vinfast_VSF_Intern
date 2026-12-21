# Deploy lên VPS Azure (T-10)

Tài liệu này vừa là hướng dẫn chạy, vừa giải thích **vì sao** làm từng bước. Làm lần lượt; mỗi bước có phần "Kiểm tra" để biết đã đúng chưa trước khi đi tiếp.

Thông số hiện tại:

| Mục        | Giá trị                                                  |
| ---------- | -------------------------------------------------------- |
| VPS        | Azure, Ubuntu 24.04, 2 CPU, 4 GB RAM, IP `20.243.162.80` |
| Tên miền   | `vfast.japaneast.cloudapp.azure.com`                     |
| SSH        | user `azureuser`, alias `vinfast-vps`                    |
| Thư mục    | `/opt/vinfast`                                           |
| Image GHCR | `ghcr.io/taitran04work/vinfast-{web,api}:<commit-sha>`   |

## 1. Bức tranh tổng thể

```
 Trình duyệt ──HTTPS:443──► container "caddy" ──/api/v1/*──► container "api" (FastAPI :8000) ──┐
                              │ tự xin/gia hạn chứng chỉ        còn lại ──► container "app" (Next.js :3000)
                              │ Let's Encrypt                                                    ▼
                                                                         container "db" (PostgreSQL, không mở ra ngoài)

 git push ──► GitHub Actions: CI (web + backend) ──► build 2 image (web, api) ──► GHCR ──SSH──► VPS: deploy.sh
              deploy.sh: kéo image ──► migrate + seed bằng image api mới ──► đổi app, api ──► health check (lỗi thì quay về bản cũ)
```

| Khái niệm                 | Hiểu ngắn gọn                                                                 | Trong dự án                                                        |
| ------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Docker image**          | "Bản đóng gói" chứa sẵn Node, code đã build, chạy giống nhau ở mọi máy        | `Dockerfile` (multi-stage: cài deps → build → runtime gọn ~200 MB) |
| **Container**             | Một image đang chạy                                                           | `app`, `api`, `db`, `caddy`                                        |
| **Docker Compose**        | File mô tả nhiều container chạy cùng nhau, mạng nội bộ, volume                | `deploy/compose.yml`                                               |
| **Volume**                | Ổ dữ liệu nằm ngoài container, xoá container không mất dữ liệu                | `db-data` (Postgres), `caddy-data` (chứng chỉ), `api-uploads`      |
| **Reverse proxy**         | Cửa ngõ nhận request từ Internet rồi chuyển vào app; lo HTTPS                 | Caddy (`deploy/Caddyfile`)                                         |
| **HTTPS / Let's Encrypt** | Chứng chỉ miễn phí, xác minh bạn sở hữu tên miền qua cổng 80                  | Caddy tự làm, không cần certbot                                    |
| **DNS name label**        | Azure cho Public IP một tên miền miễn phí `<label>.<vùng>.cloudapp.azure.com` | `vfast` → `vfast.japaneast.cloudapp.azure.com`                     |
| **GHCR**                  | Kho chứa image của GitHub (ghcr.io)                                           | `ghcr.io/taitran04work/vinfast-{web,api}:<sha>`                    |
| **GitHub Actions**        | Máy ảo của GitHub chạy theo file YAML mỗi khi push                            | `.github/workflows/ci.yml`, `deploy.yml`                           |

Một cổng chỉ do một tiến trình giữ. Caddy giữ 80/443; app chỉ nghe ở `127.0.0.1:3100` (để health check bằng `curl` trong máy) và Caddy gọi app qua mạng nội bộ của Compose bằng tên `app:3000`. Postgres không mở cổng nào ra ngoài.

## 2. Tên miền và tường lửa trên Azure

**Tên miền:** Azure Portal → Public IP address của VM → **Configuration** → **DNS name label** = `vfast` → Save. Kiểm tra trên máy bạn:

```bash
nslookup vfast.japaneast.cloudapp.azure.com     # phải ra 20.243.162.80
```

**Tường lửa (Network Security Group):** VM → **Networking → Inbound port rules**:

| Cổng | Dùng cho                      | Nguồn nên cho phép                 |
| ---- | ----------------------------- | ---------------------------------- |
| 22   | SSH                           | Chỉ IP của bạn (an toàn hơn "Any") |
| 80   | HTTP + Let's Encrypt xác minh | Any                                |
| 443  | HTTPS                         | Any                                |

## 3. SSH vào VPS bằng file `.pem`

Azure cho tải private key (`.pem`) lúc tạo VM. Cất vào `~/.ssh` và khoá quyền đọc, vì SSH từ chối key mà người khác đọc được (`UNPROTECTED PRIVATE KEY FILE`):

```bash
# Git Bash
cp ~/Downloads/ppp_key.pem ~/.ssh/vinfast-vps.pem
chmod 600 ~/.ssh/vinfast-vps.pem
```

```powershell
# PowerShell: chmod không có tác dụng trên NTFS, dùng icacls
icacls "$env:USERPROFILE\.ssh\vinfast-vps.pem" /inheritance:r /grant:r "$($env:USERNAME):R"
```

Thêm alias vào `~/.ssh/config` để chỉ cần gõ `ssh vinfast-vps` (scp và các lệnh khác cũng dùng được alias):

```
Host vinfast-vps
  HostName 20.243.162.80
  User azureuser
  IdentityFile ~/.ssh/vinfast-vps.pem
  IdentitiesOnly yes          # chỉ thử đúng key này, tránh "Too many authentication failures"
  ServerAliveInterval 60      # giữ kết nối khi ngồi yên
```

**Kiểm tra:** `ssh vinfast-vps 'echo ok'` in ra `ok`.

## 4. Xem hiện trạng VPS (chỉ đọc)

```bash
lsb_release -ds; nproc; free -h; df -h /       # Ubuntu, CPU, RAM, ổ đĩa
docker --version; docker compose version       # đã có Docker chưa
sudo ss -ltnp '( sport = :80 or sport = :443 or sport = :3100 )'   # ai đang giữ cổng
docker ps --format '{{.Names}}\t{{.Ports}}'     # container nào đang chạy
```

Nếu cổng 80/443 đã có chương trình khác giữ (một project cũ chẳng hạn), Caddy của mình sẽ báo `port is already allocated`. Hoặc tắt project cũ (mục 5), hoặc đặt `USE_CADDY=false` và cấu hình proxy cũ trỏ vào `127.0.0.1:3100`.

## 5. Dọn project cũ đang giữ 80/443 (nếu có)

Trên VPS này trước đây có project `chat22` (Caddy của nó giữ 80/443). Tắt nó nhưng **giữ dữ liệu**:

```bash
cd /opt/chat22
docker compose -f docker-compose.prod.yml --env-file .env.production down   # dừng + xoá container, GIỮ volume
crontab -l | sed 's|^\(.*chat22/scripts/backup_db.sh.*\)$|# \1|' | crontab -  # tắt cron backup của nó
```

- `down` không có `-v` thì volume (dữ liệu DB, chứng chỉ) vẫn còn: `docker volume ls`. Muốn bật lại: `up -d` cùng file.
- Chỉ xoá hẳn khi chắc không cần: `down -v` rồi `sudo rm -rf /opt/chat22`.

**Kiểm tra:** `sudo ss -ltnp '( sport = :80 or sport = :443 )'` không còn dòng nào.

## 6. Chuẩn bị VPS một lần: `deploy/bootstrap.sh`

Script làm 3 việc, chạy lại nhiều lần vẫn an toàn:

1. Cài Docker Engine + Compose plugin từ repo chính thức (nếu chưa có).
2. Tạo thư mục `/opt/vinfast` thuộc user của bạn (deploy không cần `sudo`).
3. Tạo `/opt/vinfast/.env` với mật khẩu Postgres và `AUTH_SECRET` ngẫu nhiên, `DOMAIN`, `USE_CADDY=true` (quyền `600`: chỉ bạn đọc được). Bí mật sinh ngay trên VPS, không đi qua máy khác.

```bash
# trên máy bạn, trong thư mục dự án
scp deploy/bootstrap.sh vinfast-vps:
ssh vinfast-vps 'DOMAIN=vfast.japaneast.cloudapp.azure.com bash bootstrap.sh'
```

Nếu script vừa thêm bạn vào nhóm `docker`, **đăng xuất rồi SSH lại** để có hiệu lực.

**Kiểm tra:** `ssh vinfast-vps 'docker ps && grep -v PASSWORD /opt/vinfast/.env'`.

## 7. Deploy tay lần đầu

Trước khi tự động hoá, deploy tay một lần để hiểu từng mảnh.

### 7.1. Build 2 image và đưa lên VPS

Build trên máy bạn rồi gửi qua SSH (chưa cần GHCR). Không build trên VPS vì build Next.js tốn 2–3 GB RAM. Cần cả 2 image: `deploy.sh` dừng ngay nếu thiếu `APP_IMAGE` hoặc `API_IMAGE`.

```bash
SHA=$(git rev-parse --short HEAD)

# Web (Next.js), build context là gốc repo, dùng Dockerfile ở gốc
docker build -t vinfast-web:manual \
  --build-arg NEXT_PUBLIC_SITE_URL=https://vfast.japaneast.cloudapp.azure.com \
  --build-arg GIT_SHA=$SHA .

# API (FastAPI): context vẫn là gốc repo (để chép data/catalog), Dockerfile nằm trong backend/
docker build -f backend/Dockerfile -t vinfast-api:manual --build-arg GIT_SHA=$SHA .

docker save vinfast-web:manual vinfast-api:manual | gzip | ssh vinfast-vps 'gunzip | docker load'
```

- `NEXT_PUBLIC_*` được "nướng" vào bundle lúc build, nên đổi tên miền thì phải build lại image web. Image API đọc `SITE_URL` lúc chạy (từ `DOMAIN` trong `.env`), không cần build lại.
- `docker save` xuất image ra file tar; `| ssh ... docker load` nạp thẳng ở VPS, không cần file trung gian. Một lệnh `save` nhận được nhiều image.
- Tên image không có dạng `registry/...` (như `vinfast-web:manual`) thì `deploy.sh` không `pull` mà chỉ kiểm tra image đã có trên máy.

### 7.2. Chép file cấu hình và chạy

```bash
scp deploy/compose.yml deploy/Caddyfile deploy/deploy.sh vinfast-vps:/opt/vinfast/
ssh vinfast-vps 'cd /opt/vinfast && chmod +x deploy.sh && APP_IMAGE=vinfast-web:manual API_IMAGE=vinfast-api:manual ./deploy.sh'
```

`deploy.sh` làm theo thứ tự (chi tiết ở mục 11):

1. Image từ registry (`ghcr.io/...`) thì `pull`; image build tay thì kiểm tra đã có trên máy.
2. Bật `db`, đợi healthy.
3. Chạy `alembic upgrade head` rồi `python -m app.seed` bằng image API **mới**, trong container dùng một lần. Lỗi thì dừng, container cũ vẫn chạy.
4. `up -d` các container với image mới; có `USE_CADDY=true` nên bật cả Caddy.
5. Gọi `/api/health` (app) và `/api/v1/health` (api) tối đa 60 giây. Thành công: ghi `APP_IMAGE`, `API_IMAGE` vào `.env` (để `docker compose ps`, `logs`... gõ tay biết image đang chạy), thêm một dòng vào `.deploy-history`, dọn image cũ. Thất bại: in log và **quay về image trước** (giá trị cũ trong `.env`).

**Kiểm tra:**

```bash
ssh vinfast-vps 'cd /opt/vinfast && docker compose ps && docker compose logs --tail 20 caddy'
curl -sI https://vfast.japaneast.cloudapp.azure.com | head -5     # HTTP/2 200, có x-robots-tag: noindex
curl -s https://vfast.japaneast.cloudapp.azure.com/api/health     # {"status":"ok","version":"<sha>",...}
```

Log Caddy có `certificate obtained successfully` là đã có HTTPS. Mở trình duyệt thấy ổ khoá và banner thực tập.

## 8. Tự động hoá với GitHub Actions

Luồng trong `.github/workflows/deploy.yml` khi push nhánh `nguyenquoctoan0310`:

1. **ci**: gọi lại `ci.yml`: job `check` (format, i18n, lint, typecheck, test, build Next.js) và job `backend` (ruff, pytest với Postgres thật). Hỏng thì dừng, không deploy.
2. **image** và **image-api** (chạy song song): build 2 image `vinfast-web`, `vinfast-api`, đẩy lên GHCR với tag là commit SHA (biết chính xác bản nào đang chạy) và `latest`.
3. **deploy**: SSH vào VPS, chép `compose.yml`/`Caddyfile`/`deploy.sh`, đăng nhập GHCR bằng token tạm của job, chạy `deploy.sh` với `APP_IMAGE` và `API_IMAGE` là tag SHA vừa build, đăng xuất.
4. Gọi `SITE_URL/api/health` và `SITE_URL/api/v1/health` qua HTTPS để chắc chắn người dùng thật vào được.

### 8.1. Tạo SSH key riêng cho deploy

Không dùng key cá nhân (file `.pem`): nếu lộ thì chỉ cần thu hồi key deploy.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/vinfast_deploy -N "" -C "github-actions-deploy"
cat ~/.ssh/vinfast_deploy.pub | ssh vinfast-vps 'cat >> ~/.ssh/authorized_keys'
ssh-keyscan -t ed25519 20.243.162.80     # dòng in ra dùng cho VPS_KNOWN_HOSTS
```

`VPS_KNOWN_HOSTS` để Actions chỉ tin đúng máy chủ của mình, chống bị lừa SSH vào máy giả mạo. Đối chiếu dấu vân tay với lệnh chạy trên VPS: `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.

### 8.2. Khai báo secrets và variables

Repo → **Settings → Secrets and variables → Actions** (tài khoản có quyền ghi vào repo là nhập được; nếu bị báo 403 thì nhờ chủ repo `taitran04work`).

| Loại     | Tên               | Giá trị                                                 |
| -------- | ----------------- | ------------------------------------------------------- |
| Secret   | `VPS_HOST`        | `20.243.162.80`                                         |
| Secret   | `VPS_USER`        | `azureuser`                                             |
| Secret   | `VPS_SSH_KEY`     | nội dung file `~/.ssh/vinfast_deploy` (key **private**) |
| Secret   | `VPS_KNOWN_HOSTS` | dòng in ra từ `ssh-keyscan`                             |
| Variable | `SITE_URL`        | `https://vfast.japaneast.cloudapp.azure.com`            |

Nhập bằng `gh` CLI (đọc thẳng từ file, không copy/paste nên không sót ký tự):

```bash
R=taitran04work/Vinfast_VSF_Intern
gh secret set VPS_HOST    -R $R -b "20.243.162.80"
gh secret set VPS_USER    -R $R -b "azureuser"
gh secret set VPS_SSH_KEY -R $R < ~/.ssh/vinfast_deploy
ssh-keyscan -t ed25519 20.243.162.80 2>/dev/null | gh secret set VPS_KNOWN_HOSTS -R $R
gh variable set SITE_URL  -R $R -b "https://vfast.japaneast.cloudapp.azure.com"
gh secret list -R $R; gh variable list -R $R
```

Secret bị che trong log và không đọc lại được; variable thì xem được, dùng cho giá trị không bí mật. Bật/tắt Caddy nằm trong `/opt/vinfast/.env`, không phải trên GitHub.

**Kiểm tra:** push một commit, mở tab **Actions** xem các job (ci, image, image-api, deploy) đều xanh, rồi `curl https://vfast.japaneast.cloudapp.azure.com/api/health` thấy `version` đúng SHA vừa push.

## 9. Vận hành hằng ngày

```bash
ssh vinfast-vps
cd /opt/vinfast
docker compose ps                         # trạng thái
docker compose logs -f --tail 100 app     # xem log app (Ctrl+C để thoát)
docker compose logs -f --tail 100 api     # log API: mỗi request một dòng JSON (request_id, path, status, ms)
docker compose logs --tail 50 caddy       # log HTTPS / proxy
grep _IMAGE .env; cat .deploy-history      # image đang chạy, lịch sử deploy
APP_IMAGE=ghcr.io/taitran04work/vinfast-web:<sha-cũ> API_IMAGE=ghcr.io/taitran04work/vinfast-api:<sha-cũ> ./deploy.sh   # rollback
docker compose run --rm api alembic current                  # migration đang ở bản nào
docker compose exec db psql -U vinfast vinfast -c 'select code, status from orders order by created_at desc limit 5'
docker compose exec db pg_dump -U vinfast vinfast | gzip > backup-$(date +%F).sql.gz   # sao lưu DB
```

## 10. Lỗi hay gặp

| Triệu chứng                             | Nguyên nhân thường gặp                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `Connection timed out` khi SSH          | VM đang tắt hoặc NSG chưa mở cổng 22 cho IP của bạn                                        |
| `Permission denied (publickey)`         | Sai user, sai file key, hoặc public key chưa có trong `authorized_keys`                    |
| `UNPROTECTED PRIVATE KEY FILE`          | File `.pem` cho người khác đọc: `chmod 600` / `icacls` như mục 3                           |
| `port is already allocated`             | Có chương trình khác giữ 80/443: xem mục 4, 5                                              |
| Trình duyệt báo chứng chỉ không hợp lệ  | Caddy chưa xin được: NSG chưa mở cổng 80, hoặc DNS chưa trỏ đúng IP; xem log `caddy`       |
| `502 Bad Gateway`                       | Caddy chạy nhưng app chưa lên: `docker compose ps`, `docker compose logs app`              |
| Health check thất bại trong Actions     | Xem log job "Chạy deploy.sh"; `deploy.sh` đã tự quay về image cũ                           |
| `denied` khi kéo image từ GHCR          | Workflow thiếu `packages: write`, hoặc chạy tay mà chưa `docker login ghcr.io`             |
| `Thiếu API_IMAGE` / `Thiếu AUTH_SECRET` | Chạy tay `deploy.sh` thiếu biến, hoặc `.env` trên VPS chưa có `AUTH_SECRET` (mục 11)       |
| `/api/v1/...` trả 404 nhưng web chạy    | Caddy còn dùng Caddyfile cũ: `docker compose --profile caddy up -d --force-recreate caddy` |
| Đăng nhập / đặt cọc báo `invalidOrigin` | `DOMAIN` trong `.env` khác tên miền đang mở: API so header `Origin` với `https://$DOMAIN`  |

## 11. Backend API (T-36)

API FastAPI chạy thành container `api` cạnh `app`, dùng chung Postgres `db`. Caddy chuyển `/api/v1/*` sang `api:8000`, còn lại sang `app:3000`. Container `api` không mở cổng ra ngoài: chỉ Caddy và app gọi được qua mạng nội bộ Docker.

**Biến trong `/opt/vinfast/.env` mà API cần:**

| Biến                  | Dùng cho                                               | Ghi chú                                                                             |
| --------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `AUTH_SECRET`         | Ký cookie phiên đăng nhập                              | ≥ 32 ký tự. `bootstrap.sh` đã tạo; đổi giá trị thì mọi người bị đăng xuất           |
| `DOMAIN`              | `compose.yml` tự ghép thành `SITE_URL=https://$DOMAIN` | API chỉ nhận request ghi có header `Origin` trùng giá trị này (chống CSRF)          |
| `SEED_DEMO_PASSWORD`  | Mật khẩu `demo@example.com` khi seed                   | Không có thì seed bỏ qua tài khoản này. Seed không đổi mật khẩu của tài khoản đã có |
| `SEED_ADMIN_PASSWORD` | Mật khẩu `admin@example.com` khi seed                  | Đặt mật khẩu mạnh, vì trang deploy công khai                                        |

`ENV=production`, `DATABASE_URL`, `SITE_URL` do `compose.yml` đặt, không cần ghi vào `.env`.

**Mỗi lần deploy, `deploy.sh` làm theo thứ tự:**

1. Kéo 2 image `vinfast-web:<sha>` và `vinfast-api:<sha>`.
2. `docker compose run --rm api alembic upgrade head`: chạy migration bằng image API **mới** trong một container dùng một lần. Lỗi thì dừng ngay, container cũ vẫn phục vụ bình thường.
3. `docker compose run --rm api python -m app.seed`: nạp lại danh mục xe, voucher demo, tài khoản demo. Seed là upsert nên chạy mỗi lần không nhân đôi dữ liệu.
4. `docker compose up -d`: đổi `app` và `api` sang image mới. Nếu `Caddyfile` khác lần trước thì tạo lại container `caddy` (chứng chỉ nằm trong volume nên không xin lại).
5. Đợi `/api/health` của app và `/api/v1/health` của API. Quá 60 giây thì quay về image cũ.

Migration không tự lùi khi quay về bản cũ. Vì vậy migration chỉ nên **thêm** (bảng, cột cho phép null), không xoá hay đổi tên trong cùng lần deploy.

**Kiểm tra sau khi deploy:**

```bash
curl https://vfast.japaneast.cloudapp.azure.com/api/v1/health   # {"status":"ok","db":"ok","version":"<sha>"}
curl -o /dev/null -w '%{http_code}\n' https://vfast.japaneast.cloudapp.azure.com/api/v1/docs   # 404: tài liệu API tắt ở production
```
