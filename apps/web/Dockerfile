FROM node:22-alpine AS build
WORKDIR /app

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/graphql
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

COPY apps/web/package.json ./
RUN npm install --no-audit --no-fund

COPY apps/web ./
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/out ./out
RUN npm install -g serve@14
EXPOSE 3000
CMD ["serve", "-s", "out", "-l", "3000"]
