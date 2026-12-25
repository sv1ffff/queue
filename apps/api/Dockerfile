# ---- build stage -------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

COPY apps/api/package.json ./
RUN npm install --no-audit --no-fund

COPY apps/api/tsconfig.json apps/api/tsconfig.build.json ./
COPY apps/api/prisma ./prisma
RUN npx prisma generate

COPY apps/api/src ./src
COPY apps/api/test ./test
RUN npm run build

# ---- runtime -----------------------------------------------------------------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY apps/api/package.json ./package.json

EXPOSE 4000
# Migrations run on boot so a fresh database is ready before the API serves traffic.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main.js"]
