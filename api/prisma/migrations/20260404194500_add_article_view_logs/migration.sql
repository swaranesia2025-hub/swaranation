-- CreateTable
CREATE TABLE "article_views" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "userId" TEXT,
    "ipHash" VARCHAR(128) NOT NULL,
    "userAgentHash" VARCHAR(128),
    "fingerprintHash" VARCHAR(128) NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "article_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "article_views_postId_viewedAt_idx" ON "article_views"("postId", "viewedAt" DESC);

-- CreateIndex
CREATE INDEX "article_views_userId_viewedAt_idx" ON "article_views"("userId", "viewedAt" DESC);

-- CreateIndex
CREATE INDEX "article_views_fingerprintHash_viewedAt_idx" ON "article_views"("fingerprintHash", "viewedAt" DESC);

-- CreateIndex
CREATE INDEX "article_views_viewedAt_idx" ON "article_views"("viewedAt" DESC);

-- AddForeignKey
ALTER TABLE "article_views" ADD CONSTRAINT "article_views_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_views" ADD CONSTRAINT "article_views_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
