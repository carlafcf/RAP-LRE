-- CreateEnum
CREATE TYPE "TipoMensagemModeracao" AS ENUM ('MENSAGEM', 'BLOQUEIO', 'DESBLOQUEIO');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TipoNotificacao" ADD VALUE 'AULA_BLOQUEADA';
ALTER TYPE "TipoNotificacao" ADD VALUE 'AULA_DESBLOQUEADA';
ALTER TYPE "TipoNotificacao" ADD VALUE 'MENSAGEM_MODERACAO';

-- AlterTable
ALTER TABLE "Aula" ADD COLUMN     "bloqueada" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bloqueadaEm" TIMESTAMP(3),
ADD COLUMN     "motivoBloqueio" TEXT;

-- AlterTable
ALTER TABLE "Notificacao" ALTER COLUMN "comentarioId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "MensagemModeracao" (
    "id" TEXT NOT NULL,
    "tipo" "TipoMensagemModeracao" NOT NULL DEFAULT 'MENSAGEM',
    "aulaId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MensagemModeracao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MensagemModeracao_aulaId_criadoEm_idx" ON "MensagemModeracao"("aulaId", "criadoEm");

-- AddForeignKey
ALTER TABLE "MensagemModeracao" ADD CONSTRAINT "MensagemModeracao_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensagemModeracao" ADD CONSTRAINT "MensagemModeracao_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
