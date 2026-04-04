-- DropIndex
DROP INDEX "forum_threads_content_trgm_idx";

-- DropIndex
DROP INDEX "forum_threads_title_trgm_idx";

-- CreateIndex
CREATE INDEX "forum_threads_title_idx" ON "forum_threads"("title");

-- RenameIndex
ALTER INDEX "forum_threads_hidden_created_idx" RENAME TO "forum_threads_isHidden_createdAt_idx";
