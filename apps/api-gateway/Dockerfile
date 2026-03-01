FROM node:18-alpine AS base

FROM base AS builder
WORKDIR /app
COPY package*.json ./
COPY apps/api-gateway/package*.json ./apps/api-gateway/
COPY packages/ ./packages/
RUN npm install
COPY . .
RUN npx prisma generate --schema=packages/database/prisma/schema.prisma
RUN npm run build --filter=api-gateway

FROM base AS runner
WORKDIR /app
ENV NODE_ENV production
COPY --from=builder /app/apps/api-gateway/.next/standalone ./
COPY --from=builder /app/apps/api-gateway/.next/static ./apps/api-gateway/.next/static
COPY --from=builder /app/apps/api-gateway/public ./apps/api-gateway/public

EXPOSE 3000
CMD ["node", "apps/api-gateway/server.js"]
