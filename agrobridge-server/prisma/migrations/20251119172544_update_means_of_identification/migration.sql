/*
  Warnings:

  - You are about to drop the column `name` on the `Guarantor` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId]` on the table `Guarantor` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "public"."Guarantor" DROP COLUMN "name",
ADD COLUMN     "userId" TEXT;

-- CreateTable
CREATE TABLE "public"."OverSeer" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "address" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OverSeer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MeansOfIdentification" (
    "id" TEXT NOT NULL,
    "NIN" INTEGER NOT NULL,
    "BVN" INTEGER NOT NULL,

    CONSTRAINT "MeansOfIdentification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OverSeer_userId_key" ON "public"."OverSeer"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Guarantor_userId_key" ON "public"."Guarantor"("userId");

-- AddForeignKey
ALTER TABLE "public"."Guarantor" ADD CONSTRAINT "Guarantor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
