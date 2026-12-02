-- AlterTable
ALTER TABLE "ItemPasta" ADD COLUMN     "ordem" INTEGER NOT NULL DEFAULT 0;

-- Mantém a ordem que as pastas já tinham (a aula salva mais recentemente primeiro).
UPDATE "ItemPasta" AS i
SET "ordem" = o.posicao
FROM (
  SELECT "pastaId", "aulaId", ROW_NUMBER() OVER (PARTITION BY "pastaId" ORDER BY "criadoEm" DESC) AS posicao
  FROM "ItemPasta"
) AS o
WHERE i."pastaId" = o."pastaId" AND i."aulaId" = o."aulaId";
