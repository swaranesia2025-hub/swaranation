/*
  Warnings:

  - The values [REVIEWED,IGNORED] on the enum `ReportStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `resolveNote` on the `forum_reports` table. All the data in the column will be lost.
  - You are about to drop the column `resolvedAt` on the `forum_reports` table. All the data in the column will be lost.
  - You are about to drop the column `resolvedById` on the `forum_reports` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[reporterId,targetType,targetId]` on the table `forum_reports` will be added. If there are existing duplicate values, this will fail.
  - Changed the type of `reason` on the `forum_reports` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "ReportReason" AS ENUM ('SPAM', 'HARASSMENT', 'HATE_SPEECH', 'MISINFORMATION', 'OFF_TOPIC', 'NSFW', 'VIOLENCE', 'OTHER');

-- CreateEnum
CREATE TYPE "ModerationAction" AS ENUM ('REPORT_IGNORED', 'REPORT_RESOLVED', 'CONTENT_REMOVED', 'USER_WARNED', 'USER_SUSPENDED', 'USER_BANNED', 'USER_UNBANNED', 'CONTENT_HIDDEN', 'CONTENT_RESTORED');

-- AlterEnum
BEGIN;
CREATE TYPE "ReportStatus_new" AS ENUM ('PENDING', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED');
ALTER TABLE "public"."forum_reports" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "forum_reports" ALTER COLUMN "status" TYPE "ReportStatus_new" USING ("status"::text::"ReportStatus_new");
ALTER TYPE "ReportStatus" RENAME TO "ReportStatus_old";
ALTER TYPE "ReportStatus_new" RENAME TO "ReportStatus";
DROP TYPE "public"."ReportStatus_old";
ALTER TABLE "forum_reports" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ReportTargetType" ADD VALUE 'MEDIA';
ALTER TYPE "ReportTargetType" ADD VALUE 'MESSAGE';

-- DropForeignKey
ALTER TABLE "forum_reports" DROP CONSTRAINT "forum_reports_resolvedById_fkey";

-- AlterTable
ALTER TABLE "forum_comments" ADD COLUMN     "isHidden" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "forum_reports" DROP COLUMN "resolveNote",
DROP COLUMN "resolvedAt",
DROP COLUMN "resolvedById",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "reviewNote" TEXT,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewedById" TEXT,
DROP COLUMN "reason",
ADD COLUMN     "reason" "ReportReason" NOT NULL;

-- AlterTable
ALTER TABLE "forum_threads" ADD COLUMN     "isHidden" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "moderation_logs" (
    "id" TEXT NOT NULL,
    "moderatorId" TEXT NOT NULL,
    "action" "ModerationAction" NOT NULL,
    "targetType" "ReportTargetType" NOT NULL,
    "targetId" TEXT NOT NULL,
    "targetUserId" TEXT,
    "reportId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "moderation_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "moderation_logs_moderatorId_idx" ON "moderation_logs"("moderatorId");

-- CreateIndex
CREATE INDEX "moderation_logs_targetType_targetId_idx" ON "moderation_logs"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "moderation_logs_targetUserId_idx" ON "moderation_logs"("targetUserId");

-- CreateIndex
CREATE INDEX "moderation_logs_createdAt_idx" ON "moderation_logs"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "forum_reports_createdAt_idx" ON "forum_reports"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "forum_reports_reason_idx" ON "forum_reports"("reason");

-- CreateIndex
CREATE UNIQUE INDEX "forum_reports_reporterId_targetType_targetId_key" ON "forum_reports"("reporterId", "targetType", "targetId");

-- AddForeignKey
ALTER TABLE "forum_reports" ADD CONSTRAINT "forum_reports_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_logs" ADD CONSTRAINT "moderation_logs_moderatorId_fkey" FOREIGN KEY ("moderatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_logs" ADD CONSTRAINT "moderation_logs_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
