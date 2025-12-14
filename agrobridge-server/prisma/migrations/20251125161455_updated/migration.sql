/*
  Warnings:

  - You are about to drop the column `procurementRequestId` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `references` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `repaymentId` on the `Transaction` table. All the data in the column will be lost.
  - You are about to alter the column `amount` on the `Transaction` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(12,2)`.
  - You are about to alter the column `balanceAfter` on the `Transaction` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(12,2)`.
  - A unique constraint covering the columns `[reference]` on the table `Transaction` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `reference` to the `Transaction` table without a default value. This is not possible if the table is not empty.
  - Made the column `description` on table `Transaction` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "public"."TransactionType" ADD VALUE 'EXPENSE';
ALTER TYPE "public"."TransactionType" ADD VALUE 'TRANSFER';

-- DropForeignKey
ALTER TABLE "public"."Transaction" DROP CONSTRAINT "Transaction_fromAccountId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Transaction" DROP CONSTRAINT "Transaction_procurementRequestId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Transaction" DROP CONSTRAINT "Transaction_repaymentId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Transaction" DROP CONSTRAINT "Transaction_toAccountId_fkey";

-- DropIndex
DROP INDEX "public"."Transaction_createdAt_idx";

-- DropIndex
DROP INDEX "public"."Transaction_repaymentId_key";

-- DropIndex
DROP INDEX "public"."Transaction_type_status_idx";

-- AlterTable
ALTER TABLE "public"."RepaymentSchedule" ADD COLUMN     "paidByTransactionid" TEXT;

-- AlterTable
ALTER TABLE "public"."Transaction" DROP COLUMN "procurementRequestId",
DROP COLUMN "references",
DROP COLUMN "repaymentId",
ADD COLUMN     "approvedById" TEXT,
ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "loanRequestId" TEXT,
ADD COLUMN     "procurementId" TEXT,
ADD COLUMN     "reference" TEXT NOT NULL,
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "description" SET NOT NULL,
ALTER COLUMN "balanceAfter" DROP DEFAULT,
ALTER COLUMN "balanceAfter" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "fromAccountId" DROP NOT NULL,
ALTER COLUMN "toAccountId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_reference_key" ON "public"."Transaction"("reference");

-- CreateIndex
CREATE INDEX "Transaction_userId_idx" ON "public"."Transaction"("userId");

-- CreateIndex
CREATE INDEX "Transaction_type_idx" ON "public"."Transaction"("type");

-- CreateIndex
CREATE INDEX "Transaction_status_idx" ON "public"."Transaction"("status");

-- CreateIndex
CREATE INDEX "Transaction_loanRequestId_idx" ON "public"."Transaction"("loanRequestId");

-- CreateIndex
CREATE INDEX "Transaction_orderId_idx" ON "public"."Transaction"("orderId");

-- CreateIndex
CREATE INDEX "Transaction_procurementId_idx" ON "public"."Transaction"("procurementId");

-- RenameForeignKey
ALTER TABLE "public"."Transaction" RENAME CONSTRAINT "Transaction_approvedBy_fkey" TO "Transaction_userId_fkey";

-- AddForeignKey
ALTER TABLE "public"."RepaymentSchedule" ADD CONSTRAINT "RepaymentSchedule_paidByTransactionid_fkey" FOREIGN KEY ("paidByTransactionid") REFERENCES "public"."Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Transaction" ADD CONSTRAINT "Transaction_loanRequestId_fkey" FOREIGN KEY ("loanRequestId") REFERENCES "public"."LoanRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Transaction" ADD CONSTRAINT "Transaction_procurementId_fkey" FOREIGN KEY ("procurementId") REFERENCES "public"."ProcurementRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Transaction" ADD CONSTRAINT "Transaction_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Transaction" ADD CONSTRAINT "Transaction_fromAccountId_fkey" FOREIGN KEY ("fromAccountId") REFERENCES "public"."Wallet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Transaction" ADD CONSTRAINT "Transaction_toAccountId_fkey" FOREIGN KEY ("toAccountId") REFERENCES "public"."Wallet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
