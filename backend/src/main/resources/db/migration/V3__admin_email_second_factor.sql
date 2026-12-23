-- Segundo fator por e-mail: reutiliza os desafios de uso único, vinculados ao pedido de login.
ALTER TABLE email_challenges DROP CONSTRAINT email_challenges_purpose_check;
ALTER TABLE email_challenges ADD CONSTRAINT email_challenges_purpose_check CHECK(purpose IN ('VERIFY','RESET','ADMIN_LOGIN'));
ALTER TABLE email_challenges ADD COLUMN ticket_hash char(64) UNIQUE;
ALTER TABLE email_challenges ADD CONSTRAINT admin_login_requires_ticket CHECK((purpose='ADMIN_LOGIN')=(ticket_hash IS NOT NULL));
-- O papel ADMIN só vale em sessões abertas com o segundo fator.
ALTER TABLE auth_sessions ADD COLUMN mfa_verified boolean NOT NULL DEFAULT false;
UPDATE auth_sessions SET revoked_at=now() WHERE revoked_at IS NULL AND user_id IN (SELECT user_id FROM user_roles WHERE role='ADMIN');
-- Auditoria sem códigos, tickets ou senhas.
CREATE TABLE admin_auth_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 event varchar(32) NOT NULL CHECK(event IN ('CODE_SENT','CODE_REJECTED','LOGIN_SUCCEEDED')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_auth_events_user ON admin_auth_events(user_id,created_at);
