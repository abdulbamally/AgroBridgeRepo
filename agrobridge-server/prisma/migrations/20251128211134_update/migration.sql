/*
  Warnings:

  - You are about to drop the column `userId` on the `Account` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[accountNumber]` on the table `Account` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "public"."WalletType" ADD VALUE 'UNWITHDRAWABLE_WALLET';

-- DropForeignKey
ALTER TABLE "public"."Account" DROP CONSTRAINT "Account_userId_fkey";

-- AlterTable
ALTER TABLE "public"."Account" DROP COLUMN "userId",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "status" "public"."Status" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "public"."LoanRequest" ADD COLUMN     "disbursement" TEXT;

-- AlterTable
ALTER TABLE "public"."ProcurementRequest" ADD COLUMN     "disburesement" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Account_accountNumber_key" ON "public"."Account"("accountNumber");

-- CreateIndex
CREATE INDEX "Account_accountType_idx" ON "public"."Account"("accountType");

-- CreateIndex
CREATE INDEX "Account_status_idx" ON "public"."Account"("status");
