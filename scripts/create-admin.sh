#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Credenciais preparadas localmente, nunca copiadas para a imagem ou passadas em argv.
credentials_file="${1:-.secrets/admin-bootstrap.json}"
if [[ $# -gt 1 || ! -f "$credentials_file" || ! -r "$credentials_file" ]]; then
  printf 'Informe um arquivo JSON privado com name, email e password. Padrão: .secrets/admin-bootstrap.json\n' >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  printf 'Não foi possível acessar o Docker. Execute este script em um terminal com acesso ao daemon. Nenhuma conta foi criada.\n' >&2
  exit 1
fi
# Reconstrói o backend para garantir que o JAR contém o provisionador; preserva o volume.
docker compose up --build -d backend
# Aguarda a inicialização/migração do backend antes de executar a CLI sem servidor HTTP.
ready=false
for attempt in $(seq 1 40); do
  if docker compose logs --tail=100 backend 2>/dev/null | grep -q 'Started Application'; then ready=true; break; fi
  sleep 1
done
if [[ "$ready" != true ]]; then
  printf 'Backend ainda não confirmou inicialização. Verifique docker compose logs backend e tente novamente.\n' >&2
  exit 1
fi
docker compose exec -T backend java -Dloader.main=lab.auth.AdminBootstrap \
  -cp /app/app.jar org.springframework.boot.loader.launch.PropertiesLauncher < "$credentials_file"
# Só remover a entrada sensível depois da confirmação de sucesso do processo/transação.
rm -- "$credentials_file"
printf 'Arquivo de credenciais removido após o provisionamento.\n'
