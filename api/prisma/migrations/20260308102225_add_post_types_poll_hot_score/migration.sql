-- CreateEnum
CREATE TYPE "PostType" AS ENUM ('TEXT', 'IMAGE', 'VIDEO', 'LINK', 'POLL');

-- AlterTable
ALTER TABLE "forum_threads" ADD COLUMN     "hotScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "linkDescription" TEXT,
ADD COLUMN     "linkImageUrl" TEXT,
ADD COLUMN     "linkTitle" TEXT,
ADD COLUMN     "linkUrl" TEXT,
ADD COLUMN     "type" "PostType" NOT NULL DEFAULT 'TEXT',
ADD COLUMN     "videoUrl" TEXT;

-- CreateTable
CREATE TABLE "forum_polls" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_polls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forum_poll_options" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "voteCount" INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "forum_poll_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forum_poll_votes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forum_poll_votes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "forum_polls_threadId_key" ON "forum_polls"("threadId");

-- CreateIndex
CREATE INDEX "forum_poll_options_pollId_idx" ON "forum_poll_options"("pollId");

-- CreateIndex
CREATE UNIQUE INDEX "forum_poll_votes_userId_pollId_key" ON "forum_poll_votes"("userId", "pollId");

-- CreateIndex
CREATE INDEX "forum_threads_categoryId_hotScore_idx" ON "forum_threads"("categoryId", "hotScore" DESC);

-- AddForeignKey
ALTER TABLE "forum_polls" ADD CONSTRAINT "forum_polls_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "forum_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_poll_options" ADD CONSTRAINT "forum_poll_options_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "forum_polls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_poll_votes" ADD CONSTRAINT "forum_poll_votes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_poll_votes" ADD CONSTRAINT "forum_poll_votes_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "forum_polls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_poll_votes" ADD CONSTRAINT "forum_poll_votes_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "forum_poll_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;
