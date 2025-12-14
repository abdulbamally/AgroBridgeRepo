/*
  Warnings:

  - Added the required column `references` to the `Transaction` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."Transaction" ADD COLUMN     "references" TEXT NOT NULL;
