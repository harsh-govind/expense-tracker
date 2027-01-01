-- AlterTable
ALTER TABLE "category" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

UPDATE "category"
SET "position" = "ranked"."position"
FROM (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "userId", "type" ORDER BY "id") - 1 AS "position"
  FROM "category"
) AS "ranked"
WHERE "category"."id" = "ranked"."id";
