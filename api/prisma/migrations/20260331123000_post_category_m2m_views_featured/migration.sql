-- Bootstrap missing blog core objects from legacy migration history
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type
    WHERE typname = 'PostStatus'
  ) THEN
    CREATE TYPE "PostStatus" AS ENUM ('DRAFT', 'PUBLISHED');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "categories" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "categories_slug_key" ON "categories"("slug");
CREATE INDEX IF NOT EXISTS "categories_slug_idx" ON "categories"("slug");

CREATE TABLE IF NOT EXISTS "posts" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "thumbnailUrl" TEXT,
  "tags" TEXT[],
  "views" INTEGER NOT NULL DEFAULT 0,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "status" "PostStatus" NOT NULL DEFAULT 'DRAFT',
  "publishedAt" TIMESTAMP(3),
  "authorId" TEXT NOT NULL,
  "categoryId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "posts_slug_key" ON "posts"("slug");
CREATE INDEX IF NOT EXISTS "posts_slug_idx" ON "posts"("slug");
CREATE INDEX IF NOT EXISTS "posts_status_publishedAt_idx" ON "posts"("status", "publishedAt" DESC);
CREATE INDEX IF NOT EXISTS "posts_authorId_createdAt_idx" ON "posts"("authorId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "posts_categoryId_publishedAt_idx" ON "posts"("categoryId", "publishedAt" DESC);

CREATE TABLE IF NOT EXISTS "comments" (
  "id" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "parentId" TEXT,
  "isApproved" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "comments_postId_createdAt_idx" ON "comments"("postId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "comments_authorId_createdAt_idx" ON "comments"("authorId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "comments_parentId_idx" ON "comments"("parentId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'posts_authorId_fkey'
  ) THEN
    ALTER TABLE "posts"
    ADD CONSTRAINT "posts_authorId_fkey"
    FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'posts_categoryId_fkey'
  ) THEN
    ALTER TABLE "posts"
    ADD CONSTRAINT "posts_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'comments_postId_fkey'
  ) THEN
    ALTER TABLE "comments"
    ADD CONSTRAINT "comments_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'comments_authorId_fkey'
  ) THEN
    ALTER TABLE "comments"
    ADD CONSTRAINT "comments_authorId_fkey"
    FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'comments_parentId_fkey'
  ) THEN
    ALTER TABLE "comments"
    ADD CONSTRAINT "comments_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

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
