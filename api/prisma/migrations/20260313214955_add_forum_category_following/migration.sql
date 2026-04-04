-- CreateTable
CREATE TABLE "forum_category_follows" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_category_follows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "forum_category_follows_userId_createdAt_idx" ON "forum_category_follows"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "forum_category_follows_categoryId_userId_idx" ON "forum_category_follows"("categoryId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "forum_category_follows_userId_categoryId_key" ON "forum_category_follows"("userId", "categoryId");

-- AddForeignKey
ALTER TABLE "forum_category_follows" ADD CONSTRAINT "forum_category_follows_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_category_follows" ADD CONSTRAINT "forum_category_follows_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "forum_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
