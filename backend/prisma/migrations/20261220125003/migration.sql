/*
  Warnings:

  - You are about to drop the column `category_id` on the `schedules` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[date]` on the table `schedules` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "schedules" DROP CONSTRAINT "schedules_category_id_fkey";

-- DropIndex
DROP INDEX "schedules_category_id_idx";

-- DropIndex
DROP INDEX "schedules_date_category_id_key";

-- AlterTable
ALTER TABLE "categories" ALTER COLUMN "id" SET DEFAULT "left"(replace(gen_random_uuid()::text, '-'::text, ''::text), 12);

-- AlterTable
ALTER TABLE "schedules" DROP COLUMN "category_id";

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "id" SET DEFAULT "left"(replace(gen_random_uuid()::text, '-'::text, ''::text), 12);

-- CreateIndex
CREATE UNIQUE INDEX "schedules_date_key" ON "schedules"("date");
