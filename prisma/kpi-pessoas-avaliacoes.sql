-- ============================================================
-- KPI GERENCIAL DE PESSOAS
-- Script aditivo e seguro
-- NÃO remove, altera ou reseta tabelas existentes.
-- ============================================================

BEGIN;

CREATE TABLE IF NOT EXISTS "AvaliacaoDesempenho" (
  "id" TEXT PRIMARY KEY,
  "colaboradorId" TEXT NOT NULL,
  "avaliadorId" TEXT NOT NULL,
  "competencia" VARCHAR(7) NOT NULL,

  "notaResultado" DOUBLE PRECISION NOT NULL,
  "notaComportamento" DOUBLE PRECISION NOT NULL,
  "notaEvolucao" DOUBLE PRECISION NOT NULL,
  "notaFinal" DOUBLE PRECISION NOT NULL,

  "observacaoGeral" TEXT,

  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AvaliacaoDesempenho_colaborador_fkey"
    FOREIGN KEY ("colaboradorId")
    REFERENCES "User"("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE,

  CONSTRAINT "AvaliacaoDesempenho_avaliador_fkey"
    FOREIGN KEY ("avaliadorId")
    REFERENCES "User"("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE,

  CONSTRAINT "AvaliacaoDesempenho_competencia_check"
    CHECK ("competencia" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),

  CONSTRAINT "AvaliacaoDesempenho_notas_check"
    CHECK (
      "notaResultado" BETWEEN 0 AND 10
      AND "notaComportamento" BETWEEN 0 AND 10
      AND "notaEvolucao" BETWEEN 0 AND 10
      AND "notaFinal" BETWEEN 0 AND 10
    ),

  CONSTRAINT "AvaliacaoDesempenho_colaborador_competencia_key"
    UNIQUE ("colaboradorId", "competencia")
);

CREATE TABLE IF NOT EXISTS "ItemAvaliacaoDesempenho" (
  "id" TEXT PRIMARY KEY,
  "avaliacaoId" TEXT NOT NULL,

  "criterio" VARCHAR(40) NOT NULL,
  "pilar" VARCHAR(30) NOT NULL,
  "nota" DOUBLE PRECISION NOT NULL,
  "peso" INTEGER NOT NULL,
  "observacao" TEXT,

  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ItemAvaliacaoDesempenho_avaliacao_fkey"
    FOREIGN KEY ("avaliacaoId")
    REFERENCES "AvaliacaoDesempenho"("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  CONSTRAINT "ItemAvaliacaoDesempenho_nota_check"
    CHECK ("nota" BETWEEN 0 AND 10),

  CONSTRAINT "ItemAvaliacaoDesempenho_peso_check"
    CHECK ("peso" > 0 AND "peso" <= 100),

  CONSTRAINT "ItemAvaliacaoDesempenho_avaliacao_criterio_key"
    UNIQUE ("avaliacaoId", "criterio")
);

CREATE INDEX IF NOT EXISTS
  "AvaliacaoDesempenho_colaborador_idx"
  ON "AvaliacaoDesempenho"("colaboradorId");

CREATE INDEX IF NOT EXISTS
  "AvaliacaoDesempenho_avaliador_idx"
  ON "AvaliacaoDesempenho"("avaliadorId");

CREATE INDEX IF NOT EXISTS
  "AvaliacaoDesempenho_competencia_idx"
  ON "AvaliacaoDesempenho"("competencia");

CREATE INDEX IF NOT EXISTS
  "AvaliacaoDesempenho_notaFinal_idx"
  ON "AvaliacaoDesempenho"("notaFinal");

CREATE INDEX IF NOT EXISTS
  "ItemAvaliacaoDesempenho_avaliacao_idx"
  ON "ItemAvaliacaoDesempenho"("avaliacaoId");

COMMIT;
