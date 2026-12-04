-- AlterTable
ALTER TABLE "Aula" ADD COLUMN     "codigoIa" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "codigoTexto" TEXT,
ADD COLUMN     "logica" JSONB;
