/*
  Warnings:

  - Added the required column `paymentStatus` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "public"."PaymentStatus" AS ENUM ('PENDING', 'Paid', 'REFUNDED');

-- AlterTable
ALTER TABLE "public"."Order" ADD COLUMN     "paymentStatus" "public"."PaymentStatus" NOT NULL;
