-- AlterTable
ALTER TABLE "entry" ADD COLUMN     "clientKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "entry_userId_clientKey_key" ON "entry"("userId", "clientKey");

