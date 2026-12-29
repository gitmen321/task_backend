FROM node:26-alpine AS base

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.32.1 --activate

FROM base AS build

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# Prisma config needs DATABASE_URL while generating the client.
ENV DATABASE_URL="postgresql://user:password@localhost:5432/quote_request_db?schema=public"

RUN pnpm exec prisma generate
RUN pnpm build

FROM base AS production-deps

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile

FROM base AS runtime

ENV NODE_ENV=production

COPY package.json ./
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

USER node

CMD ["node", "dist/server.js"]