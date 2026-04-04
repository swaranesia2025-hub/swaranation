-- CreateTable
CREATE TABLE "forum_thread_views" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "viewerKey" TEXT NOT NULL,
    "bucketStart" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_thread_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "forum_thread_views_threadId_viewerKey_bucketStart_key" ON "forum_thread_views"("threadId", "viewerKey", "bucketStart");

-- CreateIndex
CREATE INDEX "forum_thread_views_threadId_createdAt_idx" ON "forum_thread_views"("threadId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "forum_thread_views" ADD CONSTRAINT "forum_thread_views_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "forum_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
