#!/bin/sh
set -eu
# Apenas no primeiro volume vazio. Não imprimir os segredos no terminal.
backend_password=$(cat /run/secrets/backend_db_password)
bff_password=$(cat /run/secrets/bff_db_password)
psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set=ON_ERROR_STOP=1 \
  --set=backend_password="$backend_password" --set=bff_password="$bff_password" <<'SQL'
CREATE ROLE nara_backend LOGIN PASSWORD :'backend_password';
CREATE ROLE nara_bff LOGIN PASSWORD :'bff_password';
GRANT CONNECT ON DATABASE nara_lab TO nara_backend,nara_bff;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE,CREATE ON SCHEMA public TO nara_backend;
GRANT USAGE ON SCHEMA public TO nara_bff;
SQL
