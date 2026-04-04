-- Add production-facing fields used by homepage ranking and hero selection
ALTER TABLE "posts"
ADD COLUMN IF NOT EXISTS "views" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT false;

-- Create join table for many-to-many post-category relation
CREATE TABLE IF NOT EXISTS "post_categories" (
  "postId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "post_categories_pkey" PRIMARY KEY ("postId", "categoryId")
);

-- Migrate existing one-to-many post category links into join table
INSERT INTO "post_categories" ("postId", "categoryId")
SELECT "id", "categoryId"
FROM "posts"
WHERE "categoryId" IS NOT NULL
ON CONFLICT ("postId", "categoryId") DO NOTHING;

-- Add supporting foreign keys and indexes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'post_categories_postId_fkey'
  ) THEN
    ALTER TABLE "post_categories"
    ADD CONSTRAINT "post_categories_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'post_categories_categoryId_fkey'
  ) THEN
    ALTER TABLE "post_categories"
    ADD CONSTRAINT "post_categories_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "post_categories_categoryId_idx" ON "post_categories"("categoryId");
CREATE INDEX IF NOT EXISTS "posts_views_idx" ON "posts"("views" DESC);
CREATE INDEX IF NOT EXISTS "posts_publishedAt_idx" ON "posts"("publishedAt" DESC);

-- Remove legacy one-to-many category column from posts
ALTER TABLE "posts" DROP CONSTRAINT IF EXISTS "posts_categoryId_fkey";
DROP INDEX IF EXISTS "posts_categoryId_publishedAt_idx";
ALTER TABLE "posts" DROP COLUMN IF EXISTS "categoryId";
