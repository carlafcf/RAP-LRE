-- AlterTable
ALTER TABLE "Aula" ADD COLUMN     "componentesRobo" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Até aqui, "materiais" era preenchido na etapa "O robô": esses itens passam a ser componentes do robô.
-- "materiais" fica para os materiais da atividade (blocos, caixas, objetos da arena...).
UPDATE "Aula" SET "componentesRobo" = "materiais", "materiais" = ARRAY[]::TEXT[] WHERE cardinality("materiais") > 0;
