FROM oven/bun:alpine AS builder

WORKDIR /app

COPY package.json bun.lock ./

RUN --mount=type=cache,target=/root/.bun/install/cache \
  bun install --frozen-lockfile

COPY . .

RUN NODE_ENV=production bun run build

FROM oven/bun:alpine AS runner

WORKDIR /app

RUN apk add --no-cache wget \
  && addgroup -S -g 1001 appgroup \
  && adduser -S -u 1001 -G appgroup appuser \
  && mkdir -p /app/data \
  && chown -R appuser:appgroup /app/data \
  && rm -rf /var/cache/apk/*

# Production dependencies only: development ones are bundled into the build
COPY package.json bun.lock ./

RUN --mount=type=cache,target=/root/.bun/install/cache \
  bun install --frozen-lockfile --production

COPY --from=builder --chown=appuser:appgroup /app/build ./build

ENV NODE_ENV=production \
  HOST=0.0.0.0 \
  PORT=3000 \
  DATABASE_PATH=/app/data/spoolbox.db \
  LOG_LEVEL=info \
  BODY_SIZE_LIMIT=5M \
  BUN_RUNTIME_TRANSPILER_CACHE_PATH=0

EXPOSE 3000

# The SQLite database lives here: mount a volume to keep it
VOLUME ["/app/data"]

USER appuser

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

CMD ["bun", "./build"]