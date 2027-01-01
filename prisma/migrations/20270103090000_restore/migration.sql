-- AlterEnum
ALTER TYPE "HistoryAction" ADD VALUE 'RESTORE';

-- AlterTable
ALTER TABLE "history_event" ADD COLUMN     "snapshot" JSONB;

