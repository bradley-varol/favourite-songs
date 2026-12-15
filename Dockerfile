FROM --platform=$BUILDPLATFORM node:22-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM alpine:3.22
ARG PB_VERSION=0.40.4
ARG TARGETARCH
RUN apk add --no-cache ca-certificates unzip wget \
    && wget -q "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip" -O /tmp/pocketbase.zip \
    && mkdir -p /pb \
    && unzip -q /tmp/pocketbase.zip pocketbase -d /pb \
    && chmod +x /pb/pocketbase \
    && rm /tmp/pocketbase.zip
WORKDIR /pb
COPY --from=web /app/dist ./pb_public
COPY pb_migrations ./pb_migrations
COPY pb_hooks ./pb_hooks
EXPOSE 8090
# CI and the release check wait on this, and so does `docker compose up --wait`.
# Without a HEALTHCHECK they would settle for "running", which says nothing about
# whether PocketBase actually came up. Mirrors the check in compose.yaml.
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
    CMD wget -q -O /dev/null http://127.0.0.1:8090/api/health || exit 1
CMD ["./pocketbase", "serve", "--http=0.0.0.0:8090", "--automigrate=false"]
