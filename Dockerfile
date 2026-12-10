FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY . .
RUN npm ci
RUN npm run build

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

COPY --from=build /app/.output ./.output

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
