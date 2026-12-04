-- CreateTable
CREATE TABLE "Rascunho" (
    "id" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "dados" JSONB NOT NULL,
    "promptIa" TEXT,
    "adaptadaDeId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Rascunho_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Rascunho_autorId_atualizadoEm_idx" ON "Rascunho"("autorId", "atualizadoEm");

-- AddForeignKey
ALTER TABLE "Rascunho" ADD CONSTRAINT "Rascunho_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
