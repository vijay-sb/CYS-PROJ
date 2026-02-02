-- CreateEnum
CREATE TYPE "Environment" AS ENUM ('DEV', 'PROD');

-- AlterTable
ALTER TABLE "Secret" ADD COLUMN     "environment" "Environment" NOT NULL DEFAULT 'DEV';
