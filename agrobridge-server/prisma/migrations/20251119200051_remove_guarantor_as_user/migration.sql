/*
  Warnings:

  - You are about to drop the column `userId` on the `Guarantor` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."Guarantor" DROP CONSTRAINT "Guarantor_userId_fkey";

-- DropIndex
DROP INDEX "public"."Guarantor_userId_key";

-- AlterTable
ALTER TABLE "public"."Guarantor" DROP COLUMN "userId",
ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "middleName" TEXT,
ADD COLUMN     "surName" TEXT;
