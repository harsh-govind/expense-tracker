-- AlterTable
ALTER TABLE "entry" ADD COLUMN     "refundOfId" TEXT;

-- CreateIndex
CREATE INDEX "entry_refundOfId_idx" ON "entry"("refundOfId");

-- AddForeignKey
ALTER TABLE "entry" ADD CONSTRAINT "entry_refundOfId_fkey" FOREIGN KEY ("refundOfId") REFERENCES "entry"("id") ON DELETE SET NULL ON UPDATE CASCADE;
