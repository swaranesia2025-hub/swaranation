-- DropForeignKey
ALTER TABLE "forum_reports" DROP CONSTRAINT "report_target_user_fk";

-- AlterTable
ALTER TABLE "forum_categories" ADD COLUMN     "rules" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "forum_favorites" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_favorites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "forum_favorites_userId_createdAt_idx" ON "forum_favorites"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "forum_favorites_threadId_idx" ON "forum_favorites"("threadId");

-- CreateIndex
CREATE UNIQUE INDEX "forum_favorites_userId_threadId_key" ON "forum_favorites"("userId", "threadId");

-- AddForeignKey
ALTER TABLE "forum_favorites" ADD CONSTRAINT "forum_favorites_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_favorites" ADD CONSTRAINT "forum_favorites_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "forum_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
