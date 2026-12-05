# syntax=docker/dockerfile:1
# NutraBem: imagem do app (Next.js standalone) e do migrador do banco.

FROM node:22-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

# ---- dependências e build (nenhum segredo é necessário no build)
FROM base AS builder
COPY . .
# Redes com proxy corporativo: passe a CA com `--secret id=ca_cert,src=ca.crt` (opcional).
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    --mount=type=secret,id=ca_cert,required=false \
    if [ -f /run/secrets/ca_cert ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca_cert; fi; \
    pnpm install --frozen-lockfile
RUN --mount=type=secret,id=ca_cert,required=false \
    if [ -f /run/secrets/ca_cert ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca_cert; fi; \
    pnpm --filter @nutrabem/web build

# ---- migrações (executa uma vez e sai)
FROM builder AS migrate
WORKDIR /app/packages/db
USER node
CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

# ---- runtime mínimo, sem shell de build nem código-fonte
FROM node:22-alpine AS runner
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=builder --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/api/saude >/dev/null || exit 1
CMD ["node", "apps/web/server.js"]
