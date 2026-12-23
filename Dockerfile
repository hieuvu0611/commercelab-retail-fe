# syntax=docker/dockerfile:1
FROM node:24-alpine AS builder
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
ARG NEXT_PUBLIC_BACKOFFICE_API_BASE_URL=http://localhost:8088/api/v1
ARG NEXT_PUBLIC_NOTIFICATION_API_BASE_URL=http://localhost:8089
ARG NEXT_PUBLIC_MOCK_MODE=false
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL} \
    NEXT_PUBLIC_BACKOFFICE_API_BASE_URL=${NEXT_PUBLIC_BACKOFFICE_API_BASE_URL} \
    NEXT_PUBLIC_NOTIFICATION_API_BASE_URL=${NEXT_PUBLIC_NOTIFICATION_API_BASE_URL} \
    NEXT_PUBLIC_MOCK_MODE=${NEXT_PUBLIC_MOCK_MODE} \
    NEXT_OUTPUT_STANDALONE=true \
    NEXT_TELEMETRY_DISABLED=1

RUN pnpm build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
CMD ["node", "server.js"]
