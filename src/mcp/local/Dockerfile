# Build from parent directory (Code/) — continuum-node-sdk/ plus sibling ctm-mpc-defi/
# and ctm-market-data/. npm ci installs both libraries from the lock file.
# scripts/docker-overlay-defi.sh overlays sibling ctm-mpc-defi so unreleased defi APIs match the SDK.
# scripts/docker-overlay-market-data.sh overlays sibling ctm-market-data when that package version
# is newer than the lock. The same version keeps the lock tarball.
# push-image.sh sets the build context; see src/mcp/local/README.md.
#
# October 21, 2026 Node.js security release (22.23.4). Digest-pinned.
# 22.22.3-bookworm-slim shipped a truncated /usr/local/bin/node; the size check
# below still rejects that class of bad base image.
ARG NODE_IMAGE=node:22.23.4-bookworm-slim@sha256:5991875dfb80938dd8a6ba3fe3e96fd04929e70792762b3319d8caadbbe229bc

FROM ${NODE_IMAGE} AS deps

WORKDIR /app

ENV CONTINUUM_SKIP_VENDOR_SYNC=1

COPY continuum-node-sdk/package.json continuum-node-sdk/package-lock.json ./
RUN node --version \
    && test "$(wc -c < /usr/local/bin/node)" -gt 100000000 \
    && npm ci --ignore-scripts

COPY continuum-node-sdk/scripts ./scripts
COPY ctm-mpc-defi ./ctm-mpc-defi-sibling
COPY ctm-market-data ./ctm-market-data-sibling
RUN bash scripts/docker-overlay-defi.sh /app \
    && bash scripts/docker-overlay-market-data.sh /app

FROM deps AS builder

COPY continuum-node-sdk/tsconfig.json ./
COPY continuum-node-sdk/scripts ./scripts
COPY continuum-node-sdk/src ./src
RUN npm run build

FROM ${NODE_IMAGE} AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOME=/app
ENV CONTINUUM_SKIP_VENDOR_SYNC=1
ENV MCP_HTTP_HOST=0.0.0.0
ENV MCP_HTTP_PORT=8446
ENV MCP_HTTP_PATH=/mcp
ENV MPC_AUTH_URL=http://app
ENV MPC_AUTH_PORT=8080
ENV RAILGUN_DATA_DIR=/app/railgun_data

RUN node --version \
    && test "$(wc -c < /usr/local/bin/node)" -gt 100000000 \
    && apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

COPY continuum-node-sdk/package.json continuum-node-sdk/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY continuum-node-sdk/scripts ./scripts
COPY ctm-mpc-defi ./ctm-mpc-defi-sibling
COPY ctm-market-data ./ctm-market-data-sibling
RUN bash scripts/docker-overlay-defi.sh /app \
    && bash scripts/docker-overlay-market-data.sh /app \
    && pip3 install --break-system-packages --no-cache-dir -r scripts/telegram-search/requirements.txt \
    && pip3 install --break-system-packages --no-cache-dir -r scripts/reddit-search/requirements.txt

COPY --from=builder /app/dist ./dist
RUN bash scripts/docker-link-sdk-self.sh /app

EXPOSE 8446

CMD ["node", "dist/mcp/server/index.js"]
