-- CreateEnum
CREATE TYPE "NivelEnsino" AS ENUM ('EDUCACAO_INFANTIL', 'FUNDAMENTAL_I', 'FUNDAMENTAL_II', 'ENSINO_MEDIO', 'TECNICO');

-- CreateEnum
CREATE TYPE "OrigemAula" AS ENUM ('MANUAL', 'IA');

-- CreateTable
CREATE TABLE "Professor" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "escola" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Professor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aula" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumo" TEXT NOT NULL,
    "nivel" "NivelEnsino" NOT NULL,
    "duracaoMinutos" INTEGER NOT NULL,
    "plataforma" TEXT,
    "objetivos" TEXT[],
    "materiais" TEXT[],
    "roteiro" TEXT NOT NULL,
    "avaliacao" TEXT,
    "palavrasChave" TEXT[],
    "origem" "OrigemAula" NOT NULL DEFAULT 'MANUAL',
    "promptIa" TEXT,
    "autorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Aula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Selecao" (
    "id" TEXT NOT NULL,
    "professorId" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "escola" TEXT NOT NULL,
    "dataPrevista" TIMESTAMP(3),
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Selecao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Professor_email_key" ON "Professor"("email");

-- CreateIndex
CREATE INDEX "Aula_nivel_idx" ON "Aula"("nivel");

-- CreateIndex
CREATE UNIQUE INDEX "Selecao_professorId_aulaId_key" ON "Selecao"("professorId", "aulaId");

-- AddForeignKey
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Professor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Selecao" ADD CONSTRAINT "Selecao_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "Professor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Selecao" ADD CONSTRAINT "Selecao_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;
