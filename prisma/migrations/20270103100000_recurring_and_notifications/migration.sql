-- CreateEnum
CREATE TYPE "NotificationKind" AS ENUM ('BUDGET', 'BILL', 'CARD');

-- AlterTable
ALTER TABLE "entry" ADD COLUMN     "recurringId" TEXT,
ADD COLUMN     "recurringOn" DATE;

-- AlterTable
ALTER TABLE "money_account" ADD COLUMN     "dueDay" INTEGER,
ADD COLUMN     "statementDay" INTEGER;

-- CreateTable
CREATE TABLE "recurring" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "template" JSONB NOT NULL,
    "period" "BudgetPeriod" NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE,
    "nextOn" DATE,
    "isAutomatic" BOOLEAN NOT NULL DEFAULT true,
    "remindDays" INTEGER,
    "pausedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recurring_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "NotificationKind" NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "href" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_settings" (
    "userId" TEXT NOT NULL,
    "budgets" BOOLEAN NOT NULL DEFAULT true,
    "bills" BOOLEAN NOT NULL DEFAULT true,
    "cards" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "notification_settings_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "recurring_userId_idx" ON "recurring"("userId");

-- CreateIndex
CREATE INDEX "recurring_nextOn_idx" ON "recurring"("nextOn");

-- CreateIndex
CREATE INDEX "notification_userId_createdAt_idx" ON "notification"("userId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "notification_userId_key_key" ON "notification"("userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "entry_recurringId_recurringOn_key" ON "entry"("recurringId", "recurringOn");

-- AddForeignKey
ALTER TABLE "entry" ADD CONSTRAINT "entry_recurringId_fkey" FOREIGN KEY ("recurringId") REFERENCES "recurring"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring" ADD CONSTRAINT "recurring_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification" ADD CONSTRAINT "notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_settings" ADD CONSTRAINT "notification_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

