-- CreateEnum
CREATE TYPE "HistoryAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'ACCESS');

-- CreateTable
CREATE TABLE "history_event" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" "HistoryAction" NOT NULL,
    "area" TEXT NOT NULL,
    "itemId" TEXT,
    "title" TEXT NOT NULL,
    "changes" JSONB NOT NULL,
    "source" TEXT NOT NULL,
    "clientId" TEXT,
    "device" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "history_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "history_event_userId_createdAt_idx" ON "history_event"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "history_event_userId_itemId_idx" ON "history_event"("userId", "itemId");

-- AddForeignKey
ALTER TABLE "history_event" ADD CONSTRAINT "history_event_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

