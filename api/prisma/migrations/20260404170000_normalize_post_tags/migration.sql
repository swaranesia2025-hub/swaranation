-- CreateTable
CREATE TABLE "tags" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_tags" (
    "postId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_tags_pkey" PRIMARY KEY ("postId", "tagId")
);

-- CreateIndex
CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");

-- CreateIndex
CREATE INDEX "tags_slug_idx" ON "tags"("slug");

-- CreateIndex
CREATE INDEX "tags_name_idx" ON "tags"("name");

-- CreateIndex
CREATE INDEX "post_tags_postId_idx" ON "post_tags"("postId");

-- CreateIndex
CREATE INDEX "post_tags_tagId_idx" ON "post_tags"("tagId");

-- AddForeignKey
ALTER TABLE "post_tags" ADD CONSTRAINT "post_tags_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_tags" ADD CONSTRAINT "post_tags_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill normalized tags from legacy posts.tags text[]
WITH normalized AS (
  SELECT DISTINCT
    TRIM(BOTH '-' FROM REGEXP_REPLACE(REGEXP_REPLACE(REGEXP_REPLACE(LOWER(BTRIM(raw_tag)), '[^a-z0-9[:space:]-]', '', 'g'), '[[:space:]]+', '-', 'g'), '-+', '-', 'g')) AS slug,
    LOWER(BTRIM(raw_tag)) AS name
  FROM "posts" p,
  LATERAL UNNEST(p."tags") AS raw_tag
  WHERE BTRIM(raw_tag) <> ''
),
cleaned AS (
  SELECT slug, name
  FROM normalized
  WHERE slug <> ''
)
INSERT INTO "tags" ("id", "name", "slug", "createdAt", "updatedAt")
SELECT MD5(slug), name, slug, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM cleaned
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "post_tags" ("postId", "tagId", "createdAt")
SELECT
  p."id",
  t."id",
  CURRENT_TIMESTAMP
FROM "posts" p,
LATERAL UNNEST(p."tags") AS raw_tag
JOIN "tags" t
  ON t."slug" = TRIM(BOTH '-' FROM REGEXP_REPLACE(REGEXP_REPLACE(REGEXP_REPLACE(LOWER(BTRIM(raw_tag)), '[^a-z0-9[:space:]-]', '', 'g'), '[[:space:]]+', '-', 'g'), '-+', '-', 'g'))
WHERE BTRIM(raw_tag) <> ''
ON CONFLICT ("postId", "tagId") DO NOTHING;

-- Drop legacy denormalized tags column
ALTER TABLE "posts" DROP COLUMN IF EXISTS "tags";
