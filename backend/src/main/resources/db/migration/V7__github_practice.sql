-- Prática de GitHub: uma entrega por conta, conferida só pelo sistema.
-- repository_id é o número do GitHub, que não muda quando o repositório é renomeado.
CREATE TABLE github_practice (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 code varchar(16) NOT NULL, repository varchar(150) NOT NULL, repository_id bigint, commit_sha varchar(64),
 results jsonb, checked_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
 CHECK(completed_at IS NULL OR (repository_id IS NOT NULL AND commit_sha IS NOT NULL AND results IS NOT NULL))
);
-- O mesmo repositório não conclui a prática de duas contas.
CREATE UNIQUE INDEX github_practice_repository ON github_practice(repository_id) WHERE completed_at IS NOT NULL;
