-- CreateTable
CREATE TABLE "Curtida" (
    "usuarioId" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Curtida_pkey" PRIMARY KEY ("usuarioId","aulaId")
);

-- CreateTable
CREATE TABLE "Execucao" (
    "usuarioId" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Execucao_pkey" PRIMARY KEY ("usuarioId","aulaId")
);

-- CreateIndex
CREATE INDEX "Curtida_aulaId_idx" ON "Curtida"("aulaId");

-- CreateIndex
CREATE INDEX "Execucao_aulaId_idx" ON "Execucao"("aulaId");

-- AddForeignKey
ALTER TABLE "Curtida" ADD CONSTRAINT "Curtida_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Curtida" ADD CONSTRAINT "Curtida_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Execucao" ADD CONSTRAINT "Execucao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Execucao" ADD CONSTRAINT "Execucao_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;
