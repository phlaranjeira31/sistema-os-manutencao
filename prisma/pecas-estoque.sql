BEGIN;

-- ============================================================
-- MÓDULO DE PEÇAS E ESTOQUE - SISTEMA OS SEQUOIA
-- Fase 1
--
-- Script ADITIVO:
-- - não remove tabelas
-- - não altera registros existentes
-- - não apaga OS, preventivas, máquinas ou usuários
-- - cria apenas enums, tabelas, índices e relacionamentos novos
-- ============================================================

CREATE TYPE "CriticidadePeca" AS ENUM (
  'BAIXA',
  'MEDIA',
  'ALTA',
  'CRITICA'
);

CREATE TYPE "TipoMovimentacaoPeca" AS ENUM (
  'ENTRADA',
  'SAIDA',
  'AJUSTE_ENTRADA',
  'AJUSTE_SAIDA'
);

CREATE TYPE "OrigemMovimentacaoPeca" AS ENUM (
  'OS',
  'PREVENTIVA',
  'TROCA_AVULSA',
  'REPOSICAO_ESTOQUE',
  'INVENTARIO',
  'OUTRO'
);

CREATE TYPE "TipoIntervencaoPeca" AS ENUM (
  'SUBSTITUICAO',
  'INSTALACAO',
  'REMOCAO',
  'REPARO',
  'CONSUMO',
  'OUTRO'
);

-- ============================================================
-- CATÁLOGO MESTRE DE PEÇAS
-- ============================================================

CREATE TABLE "Peca" (
  "id" TEXT NOT NULL,
  "codigo" TEXT NOT NULL,
  "nome" TEXT NOT NULL,
  "descricao" TEXT,
  "fabricante" TEXT,
  "modelo" TEXT,
  "partNumber" TEXT,
  "categoria" TEXT,
  "unidade" TEXT NOT NULL DEFAULT 'UN',
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "empresaId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Peca_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- APLICAÇÃO DA PEÇA NA MÁQUINA
-- ============================================================

CREATE TABLE "MaquinaPeca" (
  "id" TEXT NOT NULL,
  "maquinaId" TEXT NOT NULL,
  "pecaId" TEXT NOT NULL,
  "quantidadeInstalada" INTEGER NOT NULL DEFAULT 1,
  "criticidade" "CriticidadePeca" NOT NULL DEFAULT 'MEDIA',
  "localAplicacao" TEXT,
  "observacoes" TEXT,
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "MaquinaPeca_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- ESTOQUE / RESERVA DA PEÇA
-- ============================================================

CREATE TABLE "EstoquePeca" (
  "id" TEXT NOT NULL,
  "pecaId" TEXT NOT NULL,
  "quantidadeAtual" INTEGER NOT NULL DEFAULT 0,
  "estoqueMinimo" INTEGER NOT NULL DEFAULT 0,
  "estoqueMaximo" INTEGER,
  "localizacao" TEXT,
  "observacoes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "EstoquePeca_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- HISTÓRICO DE MOVIMENTAÇÕES
--
-- A OS e a execução preventiva são OPCIONAIS.
-- Assim uma peça pode sair por:
-- - OS
-- - preventiva
-- - troca avulsa
-- - inventário
-- - outro motivo
-- ============================================================

CREATE TABLE "MovimentacaoPeca" (
  "id" TEXT NOT NULL,
  "pecaId" TEXT NOT NULL,

  "tipo" "TipoMovimentacaoPeca" NOT NULL,
  "origem" "OrigemMovimentacaoPeca" NOT NULL,
  "tipoIntervencao" "TipoIntervencaoPeca",

  "quantidade" INTEGER NOT NULL,
  "saldoAnterior" INTEGER NOT NULL,
  "saldoPosterior" INTEGER NOT NULL,

  "maquinaId" TEXT,
  "ordemServicoId" TEXT,
  "execucaoPreventivaId" TEXT,
  "usuarioId" TEXT,

  "motivo" TEXT,
  "observacoes" TEXT,

  "dataMovimentacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "MovimentacaoPeca_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- RESTRIÇÕES ÚNICAS
-- ============================================================

CREATE UNIQUE INDEX "Peca_codigo_empresaId_key"
ON "Peca"("codigo", "empresaId");

CREATE UNIQUE INDEX "MaquinaPeca_maquinaId_pecaId_key"
ON "MaquinaPeca"("maquinaId", "pecaId");

CREATE UNIQUE INDEX "EstoquePeca_pecaId_key"
ON "EstoquePeca"("pecaId");

-- ============================================================
-- ÍNDICES
-- ============================================================

CREATE INDEX "Peca_empresaId_idx" ON "Peca"("empresaId");
CREATE INDEX "Peca_nome_idx" ON "Peca"("nome");
CREATE INDEX "Peca_categoria_idx" ON "Peca"("categoria");
CREATE INDEX "Peca_ativo_idx" ON "Peca"("ativo");

CREATE INDEX "MaquinaPeca_maquinaId_idx" ON "MaquinaPeca"("maquinaId");
CREATE INDEX "MaquinaPeca_pecaId_idx" ON "MaquinaPeca"("pecaId");
CREATE INDEX "MaquinaPeca_criticidade_idx" ON "MaquinaPeca"("criticidade");
CREATE INDEX "MaquinaPeca_ativo_idx" ON "MaquinaPeca"("ativo");

CREATE INDEX "EstoquePeca_quantidadeAtual_idx"
ON "EstoquePeca"("quantidadeAtual");

CREATE INDEX "MovimentacaoPeca_pecaId_idx"
ON "MovimentacaoPeca"("pecaId");

CREATE INDEX "MovimentacaoPeca_maquinaId_idx"
ON "MovimentacaoPeca"("maquinaId");

CREATE INDEX "MovimentacaoPeca_ordemServicoId_idx"
ON "MovimentacaoPeca"("ordemServicoId");

CREATE INDEX "MovimentacaoPeca_execucaoPreventivaId_idx"
ON "MovimentacaoPeca"("execucaoPreventivaId");

CREATE INDEX "MovimentacaoPeca_usuarioId_idx"
ON "MovimentacaoPeca"("usuarioId");

CREATE INDEX "MovimentacaoPeca_tipo_idx"
ON "MovimentacaoPeca"("tipo");

CREATE INDEX "MovimentacaoPeca_origem_idx"
ON "MovimentacaoPeca"("origem");

CREATE INDEX "MovimentacaoPeca_tipoIntervencao_idx"
ON "MovimentacaoPeca"("tipoIntervencao");

CREATE INDEX "MovimentacaoPeca_dataMovimentacao_idx"
ON "MovimentacaoPeca"("dataMovimentacao");

-- ============================================================
-- CHAVES ESTRANGEIRAS
-- ============================================================

ALTER TABLE "Peca"
ADD CONSTRAINT "Peca_empresaId_fkey"
FOREIGN KEY ("empresaId")
REFERENCES "Empresa"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "MaquinaPeca"
ADD CONSTRAINT "MaquinaPeca_maquinaId_fkey"
FOREIGN KEY ("maquinaId")
REFERENCES "Maquina"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "MaquinaPeca"
ADD CONSTRAINT "MaquinaPeca_pecaId_fkey"
FOREIGN KEY ("pecaId")
REFERENCES "Peca"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "EstoquePeca"
ADD CONSTRAINT "EstoquePeca_pecaId_fkey"
FOREIGN KEY ("pecaId")
REFERENCES "Peca"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "MovimentacaoPeca"
ADD CONSTRAINT "MovimentacaoPeca_pecaId_fkey"
FOREIGN KEY ("pecaId")
REFERENCES "Peca"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "MovimentacaoPeca"
ADD CONSTRAINT "MovimentacaoPeca_maquinaId_fkey"
FOREIGN KEY ("maquinaId")
REFERENCES "Maquina"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "MovimentacaoPeca"
ADD CONSTRAINT "MovimentacaoPeca_ordemServicoId_fkey"
FOREIGN KEY ("ordemServicoId")
REFERENCES "OrdemServico"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "MovimentacaoPeca"
ADD CONSTRAINT "MovimentacaoPeca_execucaoPreventivaId_fkey"
FOREIGN KEY ("execucaoPreventivaId")
REFERENCES "ExecucaoPreventiva"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "MovimentacaoPeca"
ADD CONSTRAINT "MovimentacaoPeca_usuarioId_fkey"
FOREIGN KEY ("usuarioId")
REFERENCES "User"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

COMMIT;