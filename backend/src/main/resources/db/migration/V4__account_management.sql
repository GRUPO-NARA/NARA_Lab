-- Suspensão é reversível e independente da confirmação de e-mail; contas atuais não mudam de situação.
ALTER TABLE users ADD COLUMN suspended_at timestamptz;
-- Histórico de ações administrativas. Sem CASCADE: excluir uma conta não pode apagar a auditoria em silêncio.
CREATE TABLE admin_actions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 admin_id uuid NOT NULL REFERENCES users(id), account_id uuid NOT NULL REFERENCES users(id),
 action varchar(32) NOT NULL CHECK(action IN ('SUSPENDED','REACTIVATED','SESSION_ENDED','ALL_SESSIONS_ENDED')),
 reason varchar(500), created_at timestamptz NOT NULL DEFAULT now(),
 CHECK((action IN ('SUSPENDED','REACTIVATED'))=(reason IS NOT NULL))
);
CREATE INDEX admin_actions_account ON admin_actions(account_id,id);
