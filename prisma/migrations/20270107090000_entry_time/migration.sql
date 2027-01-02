-- AlterTable
ALTER TABLE "entry" ADD COLUMN     "time" TEXT;

-- Imported notes end with "| 31 Dec 2026, 01:03". 00:00 means the time wasn't known.
UPDATE "entry"
SET "time" = substring("description" from '\| \d{1,2} [A-Z][a-z]{2} \d{4}, (\d{2}:\d{2})')
WHERE substring("description" from '\| \d{1,2} [A-Z][a-z]{2} \d{4}, (\d{2}:\d{2})') <> '00:00';
