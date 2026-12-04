-- Busca que ignora acentos (unaccent está disponível no Postgres do Neon).
CREATE EXTENSION IF NOT EXISTS unaccent;

-- CreateEnum
CREATE TYPE "DificuldadeExecucao" AS ENUM ('FACIL', 'ADEQUADA', 'DIFICIL');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TipoNotificacao" ADD VALUE 'RELATO_EXECUCAO';
ALTER TYPE "TipoNotificacao" ADD VALUE 'NOVA_AULA_SEGUIDO';
ALTER TYPE "TipoNotificacao" ADD VALUE 'NOVO_SEGUIDOR';

-- AlterTable
ALTER TABLE "Aula" ADD COLUMN     "alunosPorKit" INTEGER,
ADD COLUMN     "anosEscolares" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "competicoes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "duracaoMinutos" INTEGER;

-- AlterTable
ALTER TABLE "Execucao" ADD COLUMN     "anoEscolar" TEXT,
ADD COLUMN     "dificuldade" "DificuldadeExecucao",
ADD COLUMN     "duracaoReal" INTEGER,
ADD COLUMN     "relato" TEXT,
ADD COLUMN     "relatoEm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Seguidor" (
    "seguidorId" TEXT NOT NULL,
    "seguidoId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Seguidor_pkey" PRIMARY KEY ("seguidorId","seguidoId")
);

-- CreateIndex
CREATE INDEX "Seguidor_seguidoId_idx" ON "Seguidor"("seguidoId");

-- AddForeignKey
ALTER TABLE "Seguidor" ADD CONSTRAINT "Seguidor_seguidorId_fkey" FOREIGN KEY ("seguidorId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seguidor" ADD CONSTRAINT "Seguidor_seguidoId_fkey" FOREIGN KEY ("seguidoId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
