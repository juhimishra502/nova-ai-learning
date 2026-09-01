# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Nova — single-container image (frontend + backend are one Next.js 16 app).
#
# There is no separate backend service: the React UI and the server side
# (SSR/RSC, redirects, security headers, and the Basic-Auth operator gate in
# src/proxy.ts) are served by ONE Node process. This multi-stage build uses
# Next's `output: "standalone"` so the final image ships only the traced files
# it needs — no full node_modules, no build toolchain.
# ---------------------------------------------------------------------------

# ---- Stage 1: install dependencies (incl. dev deps needed to build) --------
FROM node:22-alpine AS deps
WORKDIR /app
# libc compat for any native deps pulled by the toolchain.
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# ---- Stage 2: build the Next.js app ----------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Produces .next/standalone (server.js + minimal node_modules) and .next/static.
RUN npm run build

# ---- Stage 3: minimal runtime image ----------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# server.js honors PORT/HOSTNAME; bind all interfaces so the container is reachable.
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Run as an unprivileged user.
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Required runtime assets: public/ holds the Nova crew 3D models
# (public/models/nova-crew/*.glb), fonts, favicon and svgs. The standalone
# server does NOT bundle public/ or .next/static, so copy them into place.
COPY --from=builder /app/public ./public
# server.js and its traced node_modules.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# Hashed client/build assets served by server.js.
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# Lightweight liveness check against the running server.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Optional operator gate: set SITE_GATE_PASSWORD (and optionally SITE_GATE_USER)
# at `docker run` time to require HTTP Basic Auth on every route. Unset = ungated.
CMD ["node", "server.js"]
