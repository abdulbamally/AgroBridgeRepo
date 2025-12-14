-- CreateEnum
CREATE TYPE "public"."AccountTier" AS ENUM ('TIER_1', 'TIER_2', 'TIER_3');

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "accountTier" "public"."AccountTier",
ADD COLUMN     "transactionPin" TEXT;

-- CreateTable
CREATE TABLE "public"."VisitorEvent" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT,
    "eventType" TEXT NOT NULL,
    "payload" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitorEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VisitorEvent_visitorId_idx" ON "public"."VisitorEvent"("visitorId");

-- CreateIndex
CREATE INDEX "VisitorEvent_sessionId_idx" ON "public"."VisitorEvent"("sessionId");

-- CreateIndex
CREATE INDEX "VisitorEvent_userId_idx" ON "public"."VisitorEvent"("userId");

-- CreateIndex
CREATE INDEX "VisitorEvent_eventType_idx" ON "public"."VisitorEvent"("eventType");

-- CreateIndex
CREATE INDEX "VisitorEvent_createdAt_idx" ON "public"."VisitorEvent"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."VisitorEvent" ADD CONSTRAINT "VisitorEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
