-- CreateEnum
CREATE TYPE "NivelDificuldade" AS ENUM ('FACIL', 'MEDIO', 'DIFICIL');

-- AlterTable
ALTER TABLE "Aula" ADD COLUMN     "baseadaEm" TEXT,
ADD COLUMN     "baseadaEmUrl" TEXT,
ADD COLUMN     "dificuldadeMontagem" "NivelDificuldade",
ADD COLUMN     "dificuldadeProgramacao" "NivelDificuldade";

-- AlterTable
-- Pastas que já existiam foram criadas como privadas: continuam privadas. As novas nascem públicas.
ALTER TABLE "Pasta" ADD COLUMN     "publica" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Pasta" ALTER COLUMN "publica" SET DEFAULT true;

-- AlterTable
ALTER TABLE "usuario" ADD COLUMN     "mostrarEmail" BOOLEAN NOT NULL DEFAULT false;
