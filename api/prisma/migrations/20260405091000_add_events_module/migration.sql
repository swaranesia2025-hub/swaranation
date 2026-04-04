-- Create table for event landing pages
CREATE TABLE "events" (
  "id" TEXT NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "slug" VARCHAR(220) NOT NULL,
  "description" TEXT NOT NULL,
  "coverImage" TEXT NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");
CREATE INDEX "events_slug_idx" ON "events"("slug");
CREATE INDEX "events_isPublished_createdAt_idx" ON "events"("isPublished", "createdAt" DESC);

-- Create table for event gallery albums
CREATE TABLE "event_images" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "imageUrl" TEXT NOT NULL,
  "caption" VARCHAR(160),
  "order" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_images_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "event_images_eventId_order_createdAt_idx" ON "event_images"("eventId", "order", "createdAt" DESC);

ALTER TABLE "event_images"
ADD CONSTRAINT "event_images_eventId_fkey"
FOREIGN KEY ("eventId") REFERENCES "events"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- Create table to connect event and article
CREATE TABLE "event_articles" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "articleId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_articles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "event_articles_eventId_articleId_key" ON "event_articles"("eventId", "articleId");
CREATE INDEX "event_articles_articleId_idx" ON "event_articles"("articleId");
CREATE INDEX "event_articles_eventId_createdAt_idx" ON "event_articles"("eventId", "createdAt" DESC);

ALTER TABLE "event_articles"
ADD CONSTRAINT "event_articles_eventId_fkey"
FOREIGN KEY ("eventId") REFERENCES "events"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_articles"
ADD CONSTRAINT "event_articles_articleId_fkey"
FOREIGN KEY ("articleId") REFERENCES "posts"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
