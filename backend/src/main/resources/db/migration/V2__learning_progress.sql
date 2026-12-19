-- Definições imutáveis por versão: novas versões não apagam conclusões antigas.
CREATE TABLE learning_courses (
 module_id varchar(64) NOT NULL, version integer NOT NULL CHECK(version>0),
 definition jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(module_id,version)
);
CREATE TABLE learning_enrollments (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 module_id varchar(64) NOT NULL, version integer NOT NULL,
 state varchar(16) NOT NULL CHECK(state IN ('ACTIVE','PAUSED','COMPLETED')),
 started_at timestamptz, completed_at timestamptz, last_lesson_id varchar(64), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(module_id,version) REFERENCES learning_courses(module_id,version), UNIQUE(user_id,module_id)
);
CREATE UNIQUE INDEX one_active_learning_module ON learning_enrollments(user_id) WHERE state='ACTIVE';
CREATE TABLE learning_progress (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, module_id varchar(64) NOT NULL, version integer NOT NULL,
 lesson_id varchar(64) NOT NULL, viewed_at timestamptz, completed_at timestamptz,
 best_correct integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(module_id,version) REFERENCES learning_courses(module_id,version),
 PRIMARY KEY(user_id,module_id,version,lesson_id)
);
CREATE TABLE learning_runs (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 module_id varchar(64) NOT NULL, version integer NOT NULL, lesson_id varchar(64) NOT NULL,
 step_ids jsonb NOT NULL, next_step integer NOT NULL DEFAULT 0,
 next_allowed_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',
 completed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(module_id,version) REFERENCES learning_courses(module_id,version)
);
CREATE INDEX learning_runs_owner ON learning_runs(user_id,lesson_id);
CREATE TABLE learning_attempts (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, request_id uuid NOT NULL,
 module_id varchar(64) NOT NULL, version integer NOT NULL, lesson_id varchar(64) NOT NULL,
 answers jsonb NOT NULL, result jsonb NOT NULL, correct integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,request_id),
 FOREIGN KEY(module_id,version) REFERENCES learning_courses(module_id,version)
);
-- BFF permanece sem acesso às tabelas de aprendizagem: todas as operações passam pelo Spring.
