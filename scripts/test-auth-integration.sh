#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# fsync desligado abaixo: o banco é temporário e descartado ao final.
PG_BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
NARA_TEST_TEMP=$(mktemp -d /tmp/nara-auth-integration.XXXXXX)
chmod 700 "$NARA_TEST_TEMP"
cleanup() { "$PG_BIN/pg_ctl" -D "$NARA_TEST_TEMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$NARA_TEST_TEMP"; }
trap cleanup EXIT
NARA_TEST_PORT=$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1]);s.close()')
"$PG_BIN/initdb" -D "$NARA_TEST_TEMP/data" -U nara_test -A trust --no-locale --no-sync >/dev/null
"$PG_BIN/pg_ctl" -D "$NARA_TEST_TEMP/data" -l "$NARA_TEST_TEMP/postgres.log" -o "-p $NARA_TEST_PORT -h 127.0.0.1 -c unix_socket_directories='' -c dynamic_shared_memory_type=mmap -c fsync=off" start >/dev/null || { cat "$NARA_TEST_TEMP/postgres.log"; exit 1; }
"$PG_BIN/createdb" -h 127.0.0.1 -p "$NARA_TEST_PORT" -U nara_test nara_auth_test
export NARA_AUTH_TEST_DATABASE_URL="jdbc:postgresql://127.0.0.1:$NARA_TEST_PORT/nara_auth_test"
if [[ "${NARA_TEST_SKIP_BUILD:-false}" != true ]]; then
 mvn -f backend/pom.xml -Dtest="${NARA_TESTS:-AuthIntegrationTest,AdminMfaIntegrationTest,AdminDashboardIntegrationTest,AdminAccountsIntegrationTest,CaseIntegrationTest,GitHubPracticeIntegrationTest}" "$@" test
fi
# NARA_TEST_BROWSER: true = jornada de contas e aulas; case = projeto final de Backend; logic = aulas 1 e 2 de Lógica;
# leveling = mapa do Nivelamento e aula 3; conditionals = aula 4, com a pessoa andando; loops = aula 5, com a fila andando;
# structures = aula 6, com o palpite e as caixas do almoxarifado; functions = aula 7, com a máquina da oficina; objects = aula 8, com os robôs; git-commit = aula 1 de GitHub, com o estúdio de fotos; git-history = aula 2, com o arquivo de fotos; git-remote = aula 3, com o correio; git-branches = aula 4, com as duas bancadas; git-pull = aula 5, com a revisão; git-practice = prática, com um GitHub simulado; api-first = aula 1 de FastAPI, com a biblioteca; api-params = aula 2, com as estantes; api-body = aula 3, com o recebimento de livros.
if [[ "${NARA_TEST_BROWSER:-false}" != false ]]; then
 export NARA_TEST_DATABASE_URL="postgresql://nara_test@127.0.0.1:$NARA_TEST_PORT/nara_auth_test"
 export NARA_TEST_TEMP
 # NARA_TEST_SKIP_BUILD=true usa o JAR já empacotado e permite rodar as duas jornadas ao mesmo tempo.
 if [[ "${NARA_TEST_SKIP_BUILD:-false}" != true ]]; then mvn -f backend/pom.xml "$@" -DskipTests package; fi
 if [[ "$NARA_TEST_BROWSER" == case || "$NARA_TEST_BROWSER" == logic || "$NARA_TEST_BROWSER" == leveling || "$NARA_TEST_BROWSER" == conditionals || "$NARA_TEST_BROWSER" == loops || "$NARA_TEST_BROWSER" == structures || "$NARA_TEST_BROWSER" == functions || "$NARA_TEST_BROWSER" == objects || "$NARA_TEST_BROWSER" == git-commit || "$NARA_TEST_BROWSER" == git-history || "$NARA_TEST_BROWSER" == git-remote || "$NARA_TEST_BROWSER" == git-branches || "$NARA_TEST_BROWSER" == git-pull || "$NARA_TEST_BROWSER" == git-practice || "$NARA_TEST_BROWSER" == api-first || "$NARA_TEST_BROWSER" == api-params || "$NARA_TEST_BROWSER" == api-body ]]; then node "scripts/test-$NARA_TEST_BROWSER-browser.mjs"; else node scripts/test-auth-browser.mjs; fi
fi
