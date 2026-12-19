CREATE TABLE users (
 id uuid PRIMARY KEY, name varchar(120) NOT NULL, email varchar(254) UNIQUE NOT NULL,
 password_hash text NOT NULL, email_verified boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE user_roles (
 user_id uuid REFERENCES users(id) ON DELETE CASCADE, role varchar(32) NOT NULL CHECK(role IN ('LEARNER','INSTRUCTOR','ADMIN')),
 PRIMARY KEY(user_id, role)
);
CREATE TABLE auth_sessions (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL, revoked_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_sessions_user ON auth_sessions(user_id);
CREATE TABLE refresh_tokens (
 token_hash char(64) PRIMARY KEY, session_id uuid NOT NULL REFERENCES auth_sessions(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL, used_at timestamptz
);
CREATE INDEX refresh_tokens_session ON refresh_tokens(session_id);
CREATE TABLE email_challenges (
 user_id uuid REFERENCES users(id) ON DELETE CASCADE, purpose varchar(16) NOT NULL CHECK(purpose IN ('VERIFY','RESET')),
 verifier char(64) NOT NULL, expires_at timestamptz NOT NULL, attempts integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,purpose)
);
-- O BFF tem permissão apenas nesta tabela; tokens são cifrados com chave externa ao banco.
CREATE TABLE web_sessions (
 id_hash char(64) PRIMARY KEY, credentials text NOT NULL, expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX web_sessions_expiry ON web_sessions(expires_at);
CREATE TABLE auth_rate_limits (
 bucket_key char(64) PRIMARY KEY, hits integer NOT NULL, expires_at timestamptz NOT NULL
);
-- O papel do BFF é criado pelo bootstrap Docker antes de aplicar esta migração.
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='nara_bff') THEN
  GRANT SELECT,INSERT,UPDATE,DELETE ON web_sessions TO nara_bff;
 END IF;
END $$;
