/*
  Warnings:

  - The values [WITHDRAWABLE_WALLET,NON_WITHDRAWABLE_WALLET] on the enum `WalletType` will be removed. If these variants are still used in the database, this will fail.
  - Added the required column `type` to the `Notification` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."NotificationType" AS ENUM ('TRANSACTION', 'ORDER_UPDATE', 'INCOMING_TRANSFER', 'ESCROW_RELEASE', 'LOAN_STATUS', 'REFUND');

-- CreateEnum
CREATE TYPE "public"."RestrictionType" AS ENUM ('DEPOSIT_RISTRICTION', 'WITHDRAWAL_RESTRICTION', 'EXCHANGE_RESTRICTION', 'TRANSFER_RESTRICTION', 'NONE', 'OTHER');

-- AlterEnum
ALTER TYPE "public"."TransactionStatus" ADD VALUE 'REVERSED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "public"."TransactionType" ADD VALUE 'PLATFORM_COMMISSION';
ALTER TYPE "public"."TransactionType" ADD VALUE 'ESCROW_HOLD';
ALTER TYPE "public"."TransactionType" ADD VALUE 'ESCROW_RELEASE';
ALTER TYPE "public"."TransactionType" ADD VALUE 'POOL_CONTRIBUTION';

-- AlterEnum
BEGIN;
CREATE TYPE "public"."WalletType_new" AS ENUM ('USER', 'COMPANY_ESCROW', 'INVESTOR_POOL', 'COOPERATIVE_POOL', 'TAKAFUL_POOL');
ALTER TABLE "public"."Wallet" ALTER COLUMN "type" TYPE "public"."WalletType_new" USING ("type"::text::"public"."WalletType_new");
ALTER TYPE "public"."WalletType" RENAME TO "WalletType_old";
ALTER TYPE "public"."WalletType_new" RENAME TO "WalletType";
DROP TYPE "public"."WalletType_old";
COMMIT;

-- AlterTable
ALTER TABLE "public"."Notification" ADD COLUMN     "referenceId" TEXT,
ADD COLUMN     "type" "public"."NotificationType" NOT NULL;

-- AlterTable
ALTER TABLE "public"."Wallet" ADD COLUMN     "restriction" "public"."RestrictionType" NOT NULL DEFAULT 'NONE',
ALTER COLUMN "type" SET DEFAULT 'USER';

-- CreateIndex
CREATE INDEX "User_email_idx" ON "public"."User"("email");
