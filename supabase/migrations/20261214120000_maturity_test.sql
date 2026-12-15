-- ─────────────────────────────────────────────────────────────────────────────
-- Teste de Maturidade da Jornada Cristã — persistência.
-- Duas tabelas: o resultado (maturity_response) e cada resposta (maturity_answer).
-- Escrita somente via Cloudflare Function com SERVICE_ROLE (que ignora RLS);
-- leitura liberada apenas para admin. A página pública de resultado, quando
-- existir, lê por result_token através de um endpoint service_role.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Resultado de um teste concluído ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS maturity_response (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  person_name         TEXT,
  person_email        TEXT        NOT NULL,
  person_phone        TEXT,

  -- perguntas de perfil (não pontuam; a 'a' da P1 força Descoberta)
  profile_p1          TEXT,
  profile_p2          TEXT,

  -- resultado calculado (autoridade: servidor, a partir das respostas)
  stage               SMALLINT    NOT NULL CHECK (stage BETWEEN 1 AND 5),
  stage_raw           SMALLINT,
  capped_by_weakest   BOOLEAN     DEFAULT false,
  forced_discovery    BOOLEAN     DEFAULT false,
  area_levels         JSONB       NOT NULL,   -- { conhecimento:1-5, espiritual, comunidade, missao }
  area_scores         JSONB       NOT NULL,   -- { conhecimento:0-100, ... } (gráfico/evolução)
  top_strength        TEXT,                   -- área acima da etapa (ou null)
  develop_area        TEXT        NOT NULL,   -- área a desenvolver (define o curso de reforço)

  -- metadados
  result_token        TEXT        NOT NULL DEFAULT gen_random_uuid()::text,
  started_at          TIMESTAMPTZ,
  completion_seconds  INTEGER     CHECK (completion_seconds IS NULL OR completion_seconds >= 0),
  source              TEXT,
  device_type         TEXT        CHECK (device_type IS NULL OR device_type IN ('mobile','tablet','desktop')),
  user_agent          TEXT,
  ip_hash             TEXT,
  instrument_version  INTEGER     DEFAULT 1,

  -- para acompanhar a evolução entre retestes da mesma pessoa
  platform_user_email TEXT,

  -- cancelamento de e-mails (rodapé dos envios)
  unsubscribed        BOOLEAN     DEFAULT false,
  unsubscribe_token   TEXT        DEFAULT gen_random_uuid()::text,

  created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_maturity_response_token
  ON maturity_response(result_token);
CREATE INDEX IF NOT EXISTS idx_maturity_response_email
  ON maturity_response(lower(person_email));
CREATE INDEX IF NOT EXISTS idx_maturity_response_created
  ON maturity_response(created_at DESC);

-- ── Cada uma das 48 respostas (escala 1-5) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS maturity_answer (
  id                   UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
  maturity_response_id UUID     NOT NULL REFERENCES maturity_response(id) ON DELETE CASCADE,
  statement_id         SMALLINT NOT NULL CHECK (statement_id BETWEEN 1 AND 48),
  value                SMALLINT NOT NULL CHECK (value BETWEEN 1 AND 5),
  created_at           TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT maturity_answer_unique UNIQUE (maturity_response_id, statement_id)
);

CREATE INDEX IF NOT EXISTS idx_maturity_answer_response
  ON maturity_answer(maturity_response_id);
CREATE INDEX IF NOT EXISTS idx_maturity_answer_statement
  ON maturity_answer(statement_id);

-- ── RLS: escrita só service_role; leitura só admin ───────────────────────────
ALTER TABLE maturity_response ENABLE ROW LEVEL SECURITY;
ALTER TABLE maturity_answer   ENABLE ROW LEVEL SECURITY;

CREATE POLICY maturity_response_select_admin ON maturity_response
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_user pu
      WHERE lower(pu.email) = lower((auth.jwt() ->> 'email')::text)
        AND pu.role = 'ADMIN'
        AND pu.is_active = true
    )
  );

CREATE POLICY maturity_answer_select_admin ON maturity_answer
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_user pu
      WHERE lower(pu.email) = lower((auth.jwt() ->> 'email')::text)
        AND pu.role = 'ADMIN'
        AND pu.is_active = true
    )
  );
