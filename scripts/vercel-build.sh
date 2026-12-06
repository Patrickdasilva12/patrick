#!/bin/sh
# Build na Vercel: gera o Prisma Client, aplica as migrações (se houver banco) e compila o Next.
set -e
prisma generate
if [ -n "$DATABASE_URL" ]; then
  # Migrações usam a conexão direta (sem pooler) quando existir, como no Neon
  DATABASE_URL="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}" prisma migrate deploy
else
  echo "⚠ DATABASE_URL não configurada: pulando as migrações. Conecte um banco e faça Redeploy."
fi
next build
