# Deploy lên VPS Azure (T-10)

Tài liệu này vừa là hướng dẫn chạy, vừa giải thích **vì sao** làm từng bước. Làm lần lượt; mỗi bước có phần "Kiểm tra" để biết đã đúng chưa trước khi đi tiếp.

## 1. Bức tranh tổng thể

```
 Trình duyệt ──HTTPS:443──► nginx (đã có sẵn trên VPS) ──HTTP──► 127.0.0.1:3100 ──► container "app" (Next.js)
                              │ chứng chỉ Let's Encrypt (certbot)                      │
                                                                                      ▼
                                                                         container "db" (PostgreSQL, không mở ra ngoài)

 git push ──► GitHub Actions: CI (lint, typecheck, build) ──► build image ──► GHCR ──SSH──► VPS: deploy.sh kéo image, khởi động lại
```

| Khái niệm                 | Hiểu ngắn gọn                                                              | Trong dự án                                                        |
| ------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Docker image**          | "Bản đóng gói" chứa sẵn Node, code đã build, chạy giống nhau ở mọi máy     | `Dockerfile` (multi-stage: cài deps → build → runtime gọn ~200 MB) |
| **Container**             | Một image đang chạy                                                        | `app`, `db`                                                        |
| **Docker Compose**        | File mô tả nhiều container chạy cùng nhau, mạng nội bộ, volume             | `deploy/compose.yml`                                               |
| **Volume**                | Ổ dữ liệu nằm ngoài container, xoá container không mất dữ liệu             | `db-data` giữ dữ liệu Postgres                                     |
| **Reverse proxy**         | Cửa ngõ nhận request từ Internet rồi chuyển vào app; lo HTTPS              | nginx (VPS đã có) hoặc Caddy                                       |
| **HTTPS / Let's Encrypt** | Chứng chỉ miễn phí, xác minh bạn sở hữu tên miền qua cổng 80               | `certbot --nginx`                                                  |
| **sslip.io**              | Tên miền miễn phí tự trỏ về IP: `20-243-162-80.sslip.io` → `20.243.162.80` | Không cần mua domain                                               |
| **GHCR**                  | Kho chứa image của GitHub (ghcr.io)                                        | `ghcr.io/taitran04work/vinfast-web:<sha>`                          |
| **GitHub Actions**        | Máy ảo của GitHub chạy theo file YAML mỗi khi push                         | `.github/workflows/ci.yml`, `deploy.yml`                           |

Vì sao app chỉ nghe ở `127.0.0.1:3100`? Để không ai vào thẳng app bằng HTTP không mã hoá; mọi truy cập phải qua reverse proxy có HTTPS. Postgres thì không mở cổng nào ra ngoài.

## 2. Mở cổng trên Azure (Network Security Group)

Azure có tường lửa riêng ngoài VPS. Vào **Azure Portal → Virtual machine → Networking → Inbound port rules**, cần có:

| Cổng | Dùng cho                      | Nguồn nên cho phép                 |
| ---- | ----------------------------- | ---------------------------------- |
| 22   | SSH                           | Chỉ IP của bạn (an toàn hơn "Any") |
| 80   | HTTP + Let's Encrypt xác minh | Any                                |
| 443  | HTTPS                         | Any                                |

**Kiểm tra** (trên máy bạn): `ssh <user>@20.243.162.80 'echo ok'` in ra `ok`.

## 3. SSH vào VPS

```bash
ssh <user>@20.243.162.80
```

- `<user>` là tên đăng nhập lúc tạo VM (Azure hay dùng `azureuser`, nhưng có thể khác).
- `Permission denied (publickey)`: sai user hoặc key `~/.ssh/id_ed25519.pub` của máy này chưa có trong `~/.ssh/authorized_keys` trên VPS. Thêm key: Azure Portal → VM → **Reset password** → chế độ "Reset SSH public key", dán nội dung file `.pub`.
- Gợi ý: tạo alias trong `~/.ssh/config` để gõ `ssh vinfast-vps`:

```
Host vinfast-vps
  HostName 20.243.162.80
  User <user>
  IdentityFile ~/.ssh/id_ed25519
```

## 4. Xem hiện trạng VPS (chỉ đọc, không thay đổi gì)

```bash
lsb_release -ds                 # phiên bản Ubuntu
nproc; free -h; df -h /          # CPU, RAM, ổ đĩa
docker --version                 # đã có Docker chưa
sudo ss -ltnp '( sport = :80 or sport = :443 or sport = :3100 )'   # ai đang giữ cổng 80/443/3100
ls /etc/nginx/sites-enabled/     # nginx đang phục vụ những site nào
```

Ghi lại kết quả: quyết định dùng nginx sẵn có hay Caddy, và cổng 3100 có trống không.

## 5. Chuẩn bị VPS một lần: `deploy/bootstrap.sh`

Script làm 3 việc, chạy lại nhiều lần vẫn an toàn, **không động vào nginx**:

1. Cài Docker Engine + Compose plugin từ repo chính thức (nếu chưa có).
2. Tạo thư mục `/opt/vinfast` thuộc user của bạn.
3. Tạo `/opt/vinfast/.env` với mật khẩu Postgres và `AUTH_SECRET` ngẫu nhiên (quyền `600`: chỉ bạn đọc được).

```bash
# trên máy bạn, trong thư mục dự án
scp deploy/bootstrap.sh <user>@20.243.162.80:
ssh <user>@20.243.162.80 'bash bootstrap.sh'
```

Sau đó **đăng xuất rồi SSH lại** để quyền nhóm `docker` có hiệu lực.

**Kiểm tra:** `docker run --rm hello-world` chạy được không cần `sudo`; `cat /opt/vinfast/.env` có mật khẩu.

## 6. Deploy tay lần đầu

Trước khi tự động hoá, deploy tay một lần để hiểu từng mảnh.

### 6.1. Đưa image lên VPS

Cách A, build trên máy bạn rồi gửi qua SSH (không cần GHCR):

```bash
docker build -t vinfast-web:manual --build-arg NEXT_PUBLIC_SITE_URL=https://20-243-162-80.sslip.io .
docker save vinfast-web:manual | gzip | ssh <user>@20.243.162.80 'gunzip | docker load'
```

`docker save` xuất image ra một file tar; `docker load` nạp lại ở VPS. Không build trên VPS vì build Next.js tốn 2–3 GB RAM.

### 6.2. Chép file cấu hình và chạy

```bash
scp deploy/compose.yml deploy/Caddyfile deploy/deploy.sh <user>@20.243.162.80:/opt/vinfast/
ssh <user>@20.243.162.80
cd /opt/vinfast && chmod +x deploy.sh
APP_IMAGE=vinfast-web:manual ./deploy.sh
```

`deploy.sh` làm theo thứ tự: bật `db` và đợi healthy → (T-20: migrate) → đổi `app` sang image mới → gọi `/api/health` tối đa 60 giây → thành công thì ghi image vào `.deployed`; thất bại thì in log và **quay về image cũ**.

`docker compose pull` sẽ báo lỗi vì `vinfast-web:manual` không có trên registry: lần đầu deploy tay, chạy thẳng `APP_IMAGE=vinfast-web:manual docker compose up -d` rồi `curl http://127.0.0.1:3100/api/health`.

**Kiểm tra:** `docker compose ps` thấy `app` và `db` ở trạng thái `healthy`; `curl -s http://127.0.0.1:3100/api/health` trả `{"status":"ok",...}`.

## 7. Đưa ra Internet với HTTPS

### Cách 1: VPS đã có nginx (trường hợp của mình)

```bash
sudo cp /opt/vinfast/nginx-vinfast.conf /etc/nginx/sites-available/vinfast   # nhớ scp file này lên trước
sudo sed -i 's/__DOMAIN__/20-243-162-80.sslip.io/; s/__APP_PORT__/3100/' /etc/nginx/sites-available/vinfast
sudo ln -s /etc/nginx/sites-available/vinfast /etc/nginx/sites-enabled/
sudo nginx -t                    # LUÔN kiểm tra cú pháp trước khi reload, sai thì site khác cũng chết
sudo systemctl reload nginx      # reload: không ngắt kết nối đang có (khác restart)
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 20-243-162-80.sslip.io
```

`server_name` khác nhau nên site mới không ảnh hưởng các site nginx đang chạy. Certbot xác minh tên miền qua cổng 80, rồi tự thêm khối `listen 443 ssl` và chuyển hướng HTTP → HTTPS; chứng chỉ tự gia hạn bằng systemd timer.

### Cách 2: VPS trống

Không cần nginx: `USE_CADDY=true APP_IMAGE=... ./deploy.sh`. Caddy chiếm 80/443 và tự xin chứng chỉ theo `DOMAIN` trong `.env`.

**Kiểm tra:** mở `https://20-243-162-80.sslip.io`, có ổ khoá, thấy banner thực tập; `curl -I` có `x-robots-tag: noindex`.

## 8. Tự động hoá với GitHub Actions

Luồng trong `.github/workflows/deploy.yml` khi push nhánh `nguyenquoctoan0310`:

1. **ci**: gọi lại `ci.yml` (format, i18n, lint, typecheck, build). Hỏng thì dừng, không deploy.
2. **image**: build image, đẩy lên GHCR với tag là commit SHA (biết chính xác bản nào đang chạy) và `latest`.
3. **deploy**: SSH vào VPS, chép `compose.yml`/`deploy.sh`, đăng nhập GHCR bằng token tạm của job, chạy `deploy.sh`, đăng xuất.
4. Gọi `SITE_URL/api/health` qua HTTPS để chắc chắn người dùng thật vào được.

### 8.1. Tạo SSH key riêng cho deploy

Không dùng key cá nhân của bạn: nếu lộ thì chỉ cần thu hồi key deploy.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/vinfast_deploy -N "" -C "github-actions-deploy"
ssh-copy-id -i ~/.ssh/vinfast_deploy.pub <user>@20.243.162.80
ssh-keyscan -t ed25519 20.243.162.80     # dòng in ra dùng cho VPS_KNOWN_HOSTS
```

`VPS_KNOWN_HOSTS` để Actions chỉ tin đúng máy chủ của mình, chống bị lừa SSH vào máy giả mạo. Hãy đối chiếu dấu vân tay với lệnh chạy trên VPS: `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.

### 8.2. Khai báo secrets và variables

Repo → **Settings → Secrets and variables → Actions**. Cần quyền **admin** repo (chủ repo `taitran04work` làm, hoặc cấp quyền admin cho bạn).

| Loại     | Tên               | Giá trị                                                 |
| -------- | ----------------- | ------------------------------------------------------- |
| Secret   | `VPS_HOST`        | `20.243.162.80`                                         |
| Secret   | `VPS_USER`        | user SSH                                                |
| Secret   | `VPS_SSH_KEY`     | nội dung file `~/.ssh/vinfast_deploy` (key **private**) |
| Secret   | `VPS_KNOWN_HOSTS` | dòng in ra từ `ssh-keyscan`                             |
| Variable | `SITE_URL`        | `https://20-243-162-80.sslip.io`                        |
| Variable | `USE_CADDY`       | `false` (đang dùng nginx)                               |

Secret bị che trong log và không đọc lại được; variable thì xem được, dùng cho giá trị không bí mật.

**Kiểm tra:** push một commit, mở tab **Actions** xem 3 job xanh, rồi `curl https://20-243-162-80.sslip.io/api/health` thấy `version` đúng SHA vừa push.

## 9. Vận hành hằng ngày

```bash
cd /opt/vinfast
docker compose ps                         # trạng thái
docker compose logs -f --tail 100 app     # xem log app
cat .deployed                             # image đang chạy
APP_IMAGE=ghcr.io/taitran04work/vinfast-web:<sha-cũ> ./deploy.sh    # rollback về bản trước
docker compose exec db pg_dump -U vinfast vinfast | gzip > backup-$(date +%F).sql.gz   # sao lưu DB
```

## 10. Lỗi hay gặp

| Triệu chứng                         | Nguyên nhân thường gặp                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `Connection timed out` khi SSH      | VM đang tắt hoặc NSG chưa mở cổng 22 cho IP của bạn                            |
| `Permission denied (publickey)`     | Sai user, hoặc public key chưa có trong `authorized_keys`                      |
| Certbot báo lỗi xác minh            | NSG chưa mở cổng 80, hoặc tên miền không trỏ đúng IP                           |
| `502 Bad Gateway`                   | nginx chạy nhưng app chưa lên: `docker compose ps`, `docker compose logs app`  |
| Health check thất bại trong Actions | Xem log job "Chạy deploy.sh"; `deploy.sh` đã tự quay về image cũ               |
| `denied` khi kéo image từ GHCR      | Workflow thiếu `packages: write`, hoặc chạy tay mà chưa `docker login ghcr.io` |
