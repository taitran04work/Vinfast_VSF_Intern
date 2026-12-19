# syntax=docker/dockerfile:1
# Build context: thư mục gốc repo →  docker build -f client/Dockerfile .
# (.dockerignore ở gốc repo loại bỏ node_modules/dist)

FROM node:22-alpine AS build
WORKDIR /app
COPY client/package.json client/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY client/ ./
# Để trống khi FE và API cùng domain (nginx proxy /api) – mặc định.
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

FROM nginx:alpine AS runtime
# Upstream API: docker-compose = http://server:8080; Azure Container Apps = URL nội bộ của app server.
ENV API_UPSTREAM=http://server:8080
# Image nginx chính thức chạy envsubst cho /etc/nginx/templates/*.template lúc khởi động
COPY client/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
