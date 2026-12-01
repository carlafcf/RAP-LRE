-- AlterTable
ALTER TABLE "usuario" ADD COLUMN     "cidade" TEXT,
ADD COLUMN     "estado" TEXT,
ADD COLUMN     "perfilCompletoEm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ImagemEntrada" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "legenda" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImagemEntrada_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_Interesses" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_Interesses_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_Interesses_B_index" ON "_Interesses"("B");

-- AddForeignKey
ALTER TABLE "_Interesses" ADD CONSTRAINT "_Interesses_A_fkey" FOREIGN KEY ("A") REFERENCES "Disciplina"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_Interesses" ADD CONSTRAINT "_Interesses_B_fkey" FOREIGN KEY ("B") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
