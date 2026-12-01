-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TipoNotificacao" ADD VALUE 'AULA_SALVA_BLOQUEADA';
ALTER TYPE "TipoNotificacao" ADD VALUE 'AULA_SALVA_DESBLOQUEADA';
ALTER TYPE "TipoNotificacao" ADD VALUE 'AULA_EXCLUIDA';

-- DropForeignKey
ALTER TABLE "Notificacao" DROP CONSTRAINT "Notificacao_aulaId_fkey";

-- AlterTable
ALTER TABLE "Notificacao" ADD COLUMN     "tituloAula" TEXT,
ALTER COLUMN "aulaId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Pasta" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pasta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemPasta" (
    "pastaId" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ItemPasta_pkey" PRIMARY KEY ("pastaId","aulaId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Pasta_usuarioId_nome_key" ON "Pasta"("usuarioId", "nome");

-- CreateIndex
CREATE INDEX "ItemPasta_aulaId_idx" ON "ItemPasta"("aulaId");

-- AddForeignKey
ALTER TABLE "Notificacao" ADD CONSTRAINT "Notificacao_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pasta" ADD CONSTRAINT "Pasta_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPasta" ADD CONSTRAINT "ItemPasta_pastaId_fkey" FOREIGN KEY ("pastaId") REFERENCES "Pasta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPasta" ADD CONSTRAINT "ItemPasta_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;
