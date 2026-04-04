-- Enable trigram extension for efficient ILIKE/contains search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Indexes for title/content search
CREATE INDEX IF NOT EXISTS "forum_threads_title_trgm_idx"
ON "forum_threads" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "forum_threads_content_trgm_idx"
ON "forum_threads" USING GIN ("content" gin_trgm_ops);

-- Composite index for common visibility/order filter
CREATE INDEX IF NOT EXISTS "forum_threads_hidden_created_idx"
ON "forum_threads" ("isHidden", "createdAt" DESC);