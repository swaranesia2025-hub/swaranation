-- CreateEnum
CREATE TYPE "AdsPlacement" AS ENUM ('post_detail', 'tag_page');

-- CreateTable
CREATE TABLE "ads" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "image" TEXT NOT NULL,
    "description" VARCHAR(500),
    "redirectUrl" TEXT NOT NULL,
    "placement" "AdsPlacement" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ads_placement_isActive_startDate_endDate_idx" ON "ads"("placement", "isActive", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "ads_createdById_createdAt_idx" ON "ads"("createdById", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "ads" ADD CONSTRAINT "ads_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;