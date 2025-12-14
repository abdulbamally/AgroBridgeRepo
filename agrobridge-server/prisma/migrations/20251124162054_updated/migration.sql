-- AlterTable
ALTER TABLE "public"."Transaction" ADD COLUMN     "fromAccount" TEXT,
ADD COLUMN     "toAccount" TEXT;

-- RenameForeignKey
ALTER TABLE "public"."Transaction" RENAME CONSTRAINT "Transaction_userId_fkey" TO "Transaction_approvedBy_fkey";
