-- AlterTable
ALTER TABLE "forum_categories" ADD COLUMN     "accessPasswordHash" TEXT,
ADD COLUMN     "accessVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "isPrivate" BOOLEAN NOT NULL DEFAULT false;
