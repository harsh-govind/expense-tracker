-- AlterTable
ALTER TABLE "money_account" ADD COLUMN     "limitAccountId" TEXT;

-- CreateIndex
CREATE INDEX "money_account_limitAccountId_idx" ON "money_account"("limitAccountId");

-- AddForeignKey
ALTER TABLE "money_account" ADD CONSTRAINT "money_account_limitAccountId_fkey" FOREIGN KEY ("limitAccountId") REFERENCES "money_account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

