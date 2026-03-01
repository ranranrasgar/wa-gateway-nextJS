FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
COPY packages/ ./packages/
COPY apps/sender-worker/package*.json ./apps/sender-worker/

RUN npm install

COPY . .

RUN npx prisma generate --schema=packages/database/prisma/schema.prisma

# Build step if needed, or run via ts-node in dev
# For production, we usually compile to JS
RUN npm run build --filter=sender-worker

CMD ["npm", "run", "start", "--filter=sender-worker"]
