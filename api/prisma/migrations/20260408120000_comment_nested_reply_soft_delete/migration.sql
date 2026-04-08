-- Add soft-delete support for comments
ALTER TABLE "comments"
ADD COLUMN IF NOT EXISTS "isDeleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

-- Optimize reply pagination query
CREATE INDEX IF NOT EXISTS "comments_parentId_createdAt_id_idx"
ON "comments"("parentId", "createdAt", "id");
