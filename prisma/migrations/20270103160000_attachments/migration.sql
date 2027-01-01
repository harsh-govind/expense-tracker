ALTER TABLE "receipt" RENAME TO "attachment";
ALTER TABLE "attachment" RENAME CONSTRAINT "receipt_pkey" TO "attachment_pkey";
ALTER TABLE "attachment" RENAME CONSTRAINT "receipt_userId_fkey" TO "attachment_userId_fkey";
ALTER TABLE "attachment" RENAME CONSTRAINT "receipt_entryId_fkey" TO "attachment_entryId_fkey";
ALTER INDEX "receipt_userId_idx" RENAME TO "attachment_userId_idx";
ALTER INDEX "receipt_entryId_idx" RENAME TO "attachment_entryId_idx";
ALTER INDEX "receipt_detachedAt_idx" RENAME TO "attachment_detachedAt_idx";

ALTER TABLE "attachment" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'Receipt';
