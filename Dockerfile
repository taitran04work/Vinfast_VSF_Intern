# syntax=docker/dockerfile:1
# Build image production từ output "standalone" của Next.js.
#   docker build -t vinfast-web .
#   docker run -p 3000:3000 --env-file .env vinfast-web

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

# 1) Cài dependencies (cache theo lockfile)
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# 2) Build
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Biến đọc lúc build (NEXT_PUBLIC_* được nhúng vào JS; ALLOW_INDEXING quyết định noindex)
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG ALLOW_INDEXING=false
ENV NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    ALLOW_INDEXING=$ALLOW_INDEXING
RUN npm run build

# 3) Runtime: chỉ chứa file cần thiết, chạy bằng user không phải root
FROM base AS runner
ARG GIT_SHA=dev
LABEL org.opencontainers.image.source="https://github.com/taitran04work/Vinfast_VSF_Intern"
ENV NODE_ENV=production \
    GIT_SHA=$GIT_SHA \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
