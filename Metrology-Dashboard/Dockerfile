# Metrologiya tizimi: bitta konteynerda API server va sayt sahifalari.
# Ishga tushirish: docker compose up -d --build (batafsil: docs/kompyuterda-ishlatish.md)
#
# Platforma linux/amd64 (docker-compose.yml da): lockfile faqat linux-x64 (glibc) uchun yozilgan
# (pnpm-workspace.yaml dagi overrides), shuning uchun Alpine emas, Debian slim.
FROM node:22-bookworm-slim

ENV CI=true
RUN npm install -g pnpm@10.28.0

WORKDIR /app

# Avval faqat paketlar ro'yxati: kod o'zgarsa ham kutubxonalar qayta yuklanmaydi.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc tsconfig.base.json tsconfig.json ./
COPY artifacts/api-server/package.json artifacts/api-server/
COPY artifacts/metrologiya/package.json artifacts/metrologiya/
COPY artifacts/mockup-sandbox/package.json artifacts/mockup-sandbox/
COPY lib/db/package.json lib/db/
COPY lib/api-spec/package.json lib/api-spec/
COPY lib/api-zod/package.json lib/api-zod/
COPY lib/api-client-react/package.json lib/api-client-react/
COPY scripts/package.json scripts/
RUN pnpm install --frozen-lockfile

COPY . .

# Sayt sahifalari (frontend) va API serverni yig'ish.
RUN PORT=3000 BASE_PATH=/ NODE_ENV=production pnpm --filter @workspace/metrologiya run build \
 && NODE_ENV=production pnpm --filter @workspace/api-server run build

ENV NODE_ENV=production \
    PORT=3000 \
    STATIC_DIR=/app/artifacts/metrologiya/dist/public

EXPOSE 3000
CMD ["sh", "/app/docker/start.sh"]
