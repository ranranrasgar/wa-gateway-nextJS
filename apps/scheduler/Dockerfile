FROM node:18-alpine AS base

WORKDIR /app

COPY package*.json ./
COPY packages/ ./packages/
COPY apps/scheduler/package*.json ./apps/scheduler/

RUN npm install

COPY . .

RUN npx prisma generate --schema=packages/database/prisma/schema.prisma
RUN npm run build --filter=scheduler

CMD ["npm", "run", "start", "--filter=scheduler"]
