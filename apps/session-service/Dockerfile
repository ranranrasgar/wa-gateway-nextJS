FROM node:18-alpine AS base

WORKDIR /app

COPY package*.json ./
COPY packages/ ./packages/
COPY apps/session-service/package*.json ./apps/session-service/

RUN npm install

COPY . .

RUN npx prisma generate --schema=packages/database/prisma/schema.prisma
RUN npm run build --filter=session-service

CMD ["npm", "run", "start", "--filter=session-service"]
