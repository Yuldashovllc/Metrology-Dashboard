#!/bin/sh
# Konteyner ishga tushganda: avval baza jadvallarini koddagi sxemaga moslash
# (Replit'dagi scripts/post-merge.sh bilan bir xil buyruq), keyin serverni yoqish.
set -e

echo "Baza jadvallari tekshirilmoqda (drizzle-kit push)..."
pnpm --filter @workspace/db run push

echo "Server ishga tushmoqda..."
exec node --enable-source-maps /app/artifacts/api-server/dist/index.mjs
