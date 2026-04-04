-- RBAC role evolution: ADMIN -> SUPERADMIN, add AUTHOR
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON e.enumtypid = t.oid
    WHERE t.typname = 'Role' AND e.enumlabel = 'ADMIN'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON e.enumtypid = t.oid
    WHERE t.typname = 'Role' AND e.enumlabel = 'SUPERADMIN'
  ) THEN
    ALTER TYPE "Role" RENAME VALUE 'ADMIN' TO 'SUPERADMIN';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON e.enumtypid = t.oid
    WHERE t.typname = 'Role' AND e.enumlabel = 'AUTHOR'
  ) THEN
    ALTER TYPE "Role" ADD VALUE 'AUTHOR';
  END IF;
END
$$;

-- Like table for post likes
CREATE TABLE IF NOT EXISTS "likes" (
  "userId" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "likes_pkey" PRIMARY KEY ("userId", "postId")
);

-- Bookmark table for saved posts
CREATE TABLE IF NOT EXISTS "bookmarks" (
  "userId" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("userId", "postId")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'likes_userId_fkey'
  ) THEN
    ALTER TABLE "likes"
      ADD CONSTRAINT "likes_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'likes_postId_fkey'
  ) THEN
    ALTER TABLE "likes"
      ADD CONSTRAINT "likes_postId_fkey"
      FOREIGN KEY ("postId") REFERENCES "posts"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'bookmarks_userId_fkey'
  ) THEN
    ALTER TABLE "bookmarks"
      ADD CONSTRAINT "bookmarks_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'bookmarks_postId_fkey'
  ) THEN
    ALTER TABLE "bookmarks"
      ADD CONSTRAINT "bookmarks_postId_fkey"
      FOREIGN KEY ("postId") REFERENCES "posts"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS "likes_postId_idx" ON "likes"("postId");
CREATE INDEX IF NOT EXISTS "bookmarks_postId_idx" ON "bookmarks"("postId");
