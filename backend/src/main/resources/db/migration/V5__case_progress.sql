-- Case final: progresso próprio, separado do percentual das aulas.
CREATE TABLE case_definitions (
 case_id varchar(64) NOT NULL, version integer NOT NULL CHECK(version>0), definition jsonb NOT NULL,
 published_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(case_id,version)
);
CREATE TABLE case_progress (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, case_id varchar(64) NOT NULL, version integer NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
 PRIMARY KEY(user_id,case_id), FOREIGN KEY(case_id,version) REFERENCES case_definitions(case_id,version)
);
-- Uma linha por estágio iniciado. A pausa é decidida pelo relógio do banco, nunca pelo navegador.
CREATE TABLE case_stages (
 user_id uuid NOT NULL, case_id varchar(64) NOT NULL, stage_id varchar(64) NOT NULL,
 round integer NOT NULL DEFAULT 1 CHECK(round>0), chances integer NOT NULL CHECK(chances>=0),
 paused_until timestamptz, completed_at timestamptz,
 PRIMARY KEY(user_id,case_id,stage_id), FOREIGN KEY(user_id,case_id) REFERENCES case_progress(user_id,case_id) ON DELETE CASCADE,
 CHECK((chances=0)=(paused_until IS NOT NULL))
);
-- answer guarda a posição original no gabarito, independente do embaralhamento exibido.
CREATE TABLE case_answers (
 user_id uuid NOT NULL, request_id uuid NOT NULL, case_id varchar(64) NOT NULL, stage_id varchar(64) NOT NULL,
 challenge_id varchar(16) NOT NULL, round integer NOT NULL, answer jsonb NOT NULL, correct boolean NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,request_id),
 UNIQUE(user_id,case_id,challenge_id,round,answer),
 FOREIGN KEY(user_id,case_id,stage_id) REFERENCES case_stages(user_id,case_id,stage_id) ON DELETE CASCADE
);
