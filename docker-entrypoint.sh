#!/bin/sh
set -eu

echo "[liga-badminton] Syncing Prisma SQLite schema..."
/opt/prisma-cli/node_modules/.bin/prisma db push --schema=/app/prisma/schema.prisma --skip-generate --accept-data-loss

echo "[liga-badminton] Ensuring default league settings & admin user..."
node /app/prisma/bootstrap.mjs

echo "[liga-badminton] Starting Next.js server..."
exec node /app/server.js
