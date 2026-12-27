-- Personagem que percorre o mapa do Nivelamento: uma escolha por conta, igual em qualquer aparelho.
CREATE TABLE learning_characters (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 character_id varchar(32) NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
