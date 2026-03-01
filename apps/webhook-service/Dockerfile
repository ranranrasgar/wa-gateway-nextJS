FROM node:18-alpine AS base

WORKDIR /app

COPY package*.json ./
COPY packages/ ./packages/
COPY apps/webhook-service/package*.json ./apps/webhook-service/

RUN npm install

COPY . .

RUN npx prisma generate --schema=packages/database/prisma/schema.prisma
RUN npm run build --filter=webhook-service

CMD ["npm", "run", "start", "--filter=webhook-service"]
