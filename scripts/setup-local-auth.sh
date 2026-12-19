#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p .secrets
chmod 700 .secrets
# Só cria arquivos ausentes. Reexecutar não troca chaves nem perde sessões/dados.
for name in postgres-password backend-db-password bff-db-password bff-internal-secret email-challenge-secret; do
  if [[ ! -e ".secrets/$name" ]]; then openssl rand -hex 32 > ".secrets/$name"; fi
done
if [[ ! -e .secrets/web-session-key ]]; then openssl rand -base64 32 > .secrets/web-session-key; fi
if [[ ! -e .secrets/jwt-private.pem ]]; then openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out .secrets/jwt-private.pem 2>/dev/null; fi
openssl pkey -in .secrets/jwt-private.pem -pubout -out .secrets/jwt-public.pem 2>/dev/null
if [[ ! -e .secrets/bff-database-url ]]; then
  printf 'postgresql://nara_bff:%s@postgres:5432/nara_lab\n' "$(cat .secrets/bff-db-password)" > .secrets/bff-database-url
fi
if [[ ! -e .secrets/smtp-password ]]; then touch .secrets/smtp-password; fi
# Compose monta arquivos individuais como secrets, somente nos serviços autorizados.
# O diretório 0700 impede que outros usuários do host atravessem .secrets/.
# Arquivos precisam ser legíveis pelos diferentes UIDs não root dos containers.
chmod 644 .secrets/*
if [[ ! -e .env ]]; then cp .env.example .env; chmod 600 .env; fi
printf 'Configuração local criada. Segredos permanecem em .secrets/ (diretório privado).\n'
printf 'Execute: docker compose --profile dev up --build\n'
