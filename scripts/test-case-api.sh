#!/usr/bin/env bash
# Extrai do case os arquivos do painel "Sua API", compila e executa a API que o estudante monta.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d /tmp/nara-case-api.XXXXXX)
trap 'rm -rf "$work"' EXIT
cp -r backend/case-check/pom.xml backend/case-check/src "$work/"
node - "$work/src/main/java/selecao" <<'JS'
const fs = require('node:fs'), path = require('node:path');
const target = process.argv[2], files = new Map();
const course = JSON.parse(fs.readFileSync('backend/src/main/resources/learning/cases/backend.json', 'utf8'));
for (const stage of course.stages) for (const challenge of stage.challenges) for (const piece of challenge.pieces) files.set(piece.file, piece.code);
// O painel avisa que os import foram omitidos; aqui eles são devolvidos.
const imports = ['jakarta.persistence.*', 'jakarta.validation.Valid', 'jakarta.validation.constraints.*', 'java.util.*',
  'org.springframework.boot.SpringApplication', 'org.springframework.boot.autoconfigure.SpringBootApplication',
  'org.springframework.context.annotation.*', 'org.springframework.dao.*', 'org.springframework.data.jpa.repository.JpaRepository',
  'org.springframework.http.HttpStatus', 'org.springframework.security.config.Customizer',
  'org.springframework.security.config.annotation.web.builders.HttpSecurity', 'org.springframework.security.config.http.SessionCreationPolicy',
  'org.springframework.security.core.Authentication', 'org.springframework.security.web.SecurityFilterChain',
  'org.springframework.stereotype.Service', 'org.springframework.transaction.CannotCreateTransactionException',
  'org.springframework.transaction.annotation.Transactional', 'org.springframework.web.bind.MethodArgumentNotValidException',
  'org.springframework.web.bind.annotation.*', 'static org.springframework.http.HttpMethod.*'];
fs.mkdirSync(target, { recursive: true });
for (const [file, code] of files) fs.writeFileSync(path.join(target, file), `package selecao;\n${imports.map(i => `import ${i};`).join('\n')}\n${code}\n`);
console.log(`${files.size} arquivos da API extraídos do case`);
JS
mvn -f "$work/pom.xml" "$@" test
