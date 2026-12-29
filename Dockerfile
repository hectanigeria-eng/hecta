# syntax=docker/dockerfile:1

# ---- Base ----
# Pin to the Node major used in development (v22). Alpine keeps the image small.
FROM node:22-alpine AS base
# pnpm via corepack — version comes from package.json "packageManager".
RUN corepack enable
WORKDIR /app

# ---- Dependencies ----
# Install full deps (incl. dev) using only the lockfile so this layer is cached
# until dependencies actually change.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ---- Builder ----
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Cap the build's heap so it GCs under memory pressure instead of being
# OOM-killed on a memory-constrained build host. Safe for hosts with >=2GB free.
ENV NODE_OPTIONS=--max-old-space-size=2048
# Next embeds rewrites during the build. The browser always uses the same origin.
ARG INTERNAL_API_URL=http://hecta-api:4000
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_API_URL=/api
RUN pnpm build

# ---- Runner ----
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Coolify routes traffic to this port.
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Server-rendered requests and the readiness endpoint use the same API origin.
ARG INTERNAL_API_URL=http://hecta-api:4000
ENV INTERNAL_API_URL=${INTERNAL_API_URL}

# Run as a non-root user.
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

# Standalone output bundles only the files needed to run the server.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

# Keep the public homepage available when the API is starting or recovering.
# /api/health remains the end-to-end check for Next, Express and PostgreSQL.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["node", "server.js"]
