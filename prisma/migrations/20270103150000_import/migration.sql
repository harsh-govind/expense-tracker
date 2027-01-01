-- AlterTable
ALTER TABLE "entry" ADD COLUMN     "importId" TEXT;

-- CreateTable
CREATE TABLE "import_batch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_batch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "import_batch_userId_idx" ON "import_batch"("userId");

-- CreateIndex
CREATE INDEX "entry_importId_idx" ON "entry"("importId");

-- AddForeignKey
ALTER TABLE "entry" ADD CONSTRAINT "entry_importId_fkey" FOREIGN KEY ("importId") REFERENCES "import_batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batch" ADD CONSTRAINT "import_batch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

