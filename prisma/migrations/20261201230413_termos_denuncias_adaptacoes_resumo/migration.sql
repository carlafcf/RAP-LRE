-- CreateEnum
CREATE TYPE "MotivoDenuncia" AS ENUM ('IMAGEM_SEM_AUTORIZACAO', 'CONTEUDO_INCORRETO', 'COPIA_SEM_CREDITO', 'CONTEUDO_INADEQUADO', 'OUTRO');

-- CreateEnum
CREATE TYPE "StatusDenuncia" AS ENUM ('ABERTA', 'PROCEDENTE', 'DESCARTADA');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TipoNotificacao" ADD VALUE 'DENUNCIA_RECEBIDA';
ALTER TYPE "TipoNotificacao" ADD VALUE 'DENUNCIA_ANALISADA';
ALTER TYPE "TipoNotificacao" ADD VALUE 'AULA_ADAPTADA';

-- AlterTable
ALTER TABLE "Aula" ADD COLUMN     "adaptadaDeAutor" TEXT,
ADD COLUMN     "adaptadaDeId" TEXT,
ADD COLUMN     "adaptadaDeTitulo" TEXT,
ADD COLUMN     "autorizacaoImagemEm" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "usuario" ADD COLUMN     "resumoSemanal" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "termosAceitosEm" TIMESTAMP(3),
ADD COLUMN     "ultimoResumoEm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Denuncia" (
    "id" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "motivo" "MotivoDenuncia" NOT NULL,
    "descricao" TEXT,
    "status" "StatusDenuncia" NOT NULL DEFAULT 'ABERTA',
    "resolvidaPorId" TEXT,
    "resolvidaEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Denuncia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Denuncia_status_criadoEm_idx" ON "Denuncia"("status", "criadoEm");

-- CreateIndex
CREATE INDEX "Denuncia_aulaId_idx" ON "Denuncia"("aulaId");

-- AddForeignKey
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_adaptadaDeId_fkey" FOREIGN KEY ("adaptadaDeId") REFERENCES "Aula"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Denuncia" ADD CONSTRAINT "Denuncia_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Denuncia" ADD CONSTRAINT "Denuncia_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Denuncia" ADD CONSTRAINT "Denuncia_resolvidaPorId_fkey" FOREIGN KEY ("resolvidaPorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
