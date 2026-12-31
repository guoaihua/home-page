FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY public ./public
RUN npm run build

# Avoid Alpine musl pwritev2 on older EL7 Docker hosts.
FROM nginx:stable-trixie
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 80
