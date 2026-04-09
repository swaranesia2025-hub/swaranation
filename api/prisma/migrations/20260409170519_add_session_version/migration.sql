/*
  Warnings:

  - The values [MODERATOR,SUPER_ADMIN] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the `direct_messages` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_bookmarks` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_categories` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_category_follows` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_comment_votes` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_comments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_favorites` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_poll_options` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_poll_votes` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_polls` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_reports` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_sections` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_tags` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_thread_tags` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_thread_views` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_thread_votes` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `forum_threads` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `messages` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `moderation_logs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `notifications` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_settings` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `rooms` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('SUPERADMIN', 'AUTHOR', 'USER');
ALTER TABLE "public"."users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'USER';
COMMIT;

-- DropForeignKey
ALTER TABLE "comments" DROP CONSTRAINT "comments_parentId_fkey";

-- DropForeignKey
ALTER TABLE "direct_messages" DROP CONSTRAINT "direct_messages_receiverId_fkey";

-- DropForeignKey
ALTER TABLE "direct_messages" DROP CONSTRAINT "direct_messages_replyToId_fkey";

-- DropForeignKey
ALTER TABLE "direct_messages" DROP CONSTRAINT "direct_messages_senderId_fkey";

-- DropForeignKey
ALTER TABLE "forum_bookmarks" DROP CONSTRAINT "forum_bookmarks_threadId_fkey";

-- DropForeignKey
ALTER TABLE "forum_bookmarks" DROP CONSTRAINT "forum_bookmarks_userId_fkey";

-- DropForeignKey
ALTER TABLE "forum_categories" DROP CONSTRAINT "forum_categories_sectionId_fkey";

-- DropForeignKey
ALTER TABLE "forum_category_follows" DROP CONSTRAINT "forum_category_follows_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "forum_category_follows" DROP CONSTRAINT "forum_category_follows_userId_fkey";

-- DropForeignKey
ALTER TABLE "forum_comment_votes" DROP CONSTRAINT "forum_comment_votes_commentId_fkey";

-- DropForeignKey
ALTER TABLE "forum_comment_votes" DROP CONSTRAINT "forum_comment_votes_userId_fkey";

-- DropForeignKey
ALTER TABLE "forum_comments" DROP CONSTRAINT "forum_comments_authorId_fkey";

-- DropForeignKey
ALTER TABLE "forum_comments" DROP CONSTRAINT "forum_comments_parentId_fkey";

-- DropForeignKey
ALTER TABLE "forum_comments" DROP CONSTRAINT "forum_comments_threadId_fkey";

-- DropForeignKey
ALTER TABLE "forum_favorites" DROP CONSTRAINT "forum_favorites_threadId_fkey";

-- DropForeignKey
ALTER TABLE "forum_favorites" DROP CONSTRAINT "forum_favorites_userId_fkey";

-- DropForeignKey
ALTER TABLE "forum_poll_options" DROP CONSTRAINT "forum_poll_options_pollId_fkey";

-- DropForeignKey
ALTER TABLE "forum_poll_votes" DROP CONSTRAINT "forum_poll_votes_optionId_fkey";

-- DropForeignKey
ALTER TABLE "forum_poll_votes" DROP CONSTRAINT "forum_poll_votes_pollId_fkey";

-- DropForeignKey
ALTER TABLE "forum_poll_votes" DROP CONSTRAINT "forum_poll_votes_userId_fkey";

-- DropForeignKey
ALTER TABLE "forum_polls" DROP CONSTRAINT "forum_polls_threadId_fkey";

-- DropForeignKey
ALTER TABLE "forum_reports" DROP CONSTRAINT "forum_reports_reporterId_fkey";

-- DropForeignKey
ALTER TABLE "forum_reports" DROP CONSTRAINT "forum_reports_reviewedById_fkey";

-- DropForeignKey
ALTER TABLE "forum_thread_tags" DROP CONSTRAINT "forum_thread_tags_tagId_fkey";

-- DropForeignKey
ALTER TABLE "forum_thread_tags" DROP CONSTRAINT "forum_thread_tags_threadId_fkey";

-- DropForeignKey
ALTER TABLE "forum_thread_views" DROP CONSTRAINT "forum_thread_views_threadId_fkey";

-- DropForeignKey
ALTER TABLE "forum_thread_votes" DROP CONSTRAINT "forum_thread_votes_threadId_fkey";

-- DropForeignKey
ALTER TABLE "forum_thread_votes" DROP CONSTRAINT "forum_thread_votes_userId_fkey";

-- DropForeignKey
ALTER TABLE "forum_threads" DROP CONSTRAINT "forum_threads_authorId_fkey";

-- DropForeignKey
ALTER TABLE "forum_threads" DROP CONSTRAINT "forum_threads_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_replyToId_fkey";

-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_roomId_fkey";

-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_userId_fkey";

-- DropForeignKey
ALTER TABLE "moderation_logs" DROP CONSTRAINT "moderation_logs_moderatorId_fkey";

-- DropForeignKey
ALTER TABLE "moderation_logs" DROP CONSTRAINT "moderation_logs_targetUserId_fkey";

-- DropForeignKey
ALTER TABLE "notifications" DROP CONSTRAINT "notifications_userId_fkey";

-- DropForeignKey
ALTER TABLE "rooms" DROP CONSTRAINT "rooms_createdBy_fkey";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "sessionVersion" INTEGER NOT NULL DEFAULT 1;

-- DropTable
DROP TABLE "direct_messages";

-- DropTable
DROP TABLE "forum_bookmarks";

-- DropTable
DROP TABLE "forum_categories";

-- DropTable
DROP TABLE "forum_category_follows";

-- DropTable
DROP TABLE "forum_comment_votes";

-- DropTable
DROP TABLE "forum_comments";

-- DropTable
DROP TABLE "forum_favorites";

-- DropTable
DROP TABLE "forum_poll_options";

-- DropTable
DROP TABLE "forum_poll_votes";

-- DropTable
DROP TABLE "forum_polls";

-- DropTable
DROP TABLE "forum_reports";

-- DropTable
DROP TABLE "forum_sections";

-- DropTable
DROP TABLE "forum_tags";

-- DropTable
DROP TABLE "forum_thread_tags";

-- DropTable
DROP TABLE "forum_thread_views";

-- DropTable
DROP TABLE "forum_thread_votes";

-- DropTable
DROP TABLE "forum_threads";

-- DropTable
DROP TABLE "messages";

-- DropTable
DROP TABLE "moderation_logs";

-- DropTable
DROP TABLE "notifications";

-- DropTable
DROP TABLE "platform_settings";

-- DropTable
DROP TABLE "rooms";

-- DropEnum
DROP TYPE "MessageType";

-- DropEnum
DROP TYPE "ModerationAction";

-- DropEnum
DROP TYPE "NotificationType";

-- DropEnum
DROP TYPE "PostType";

-- DropEnum
DROP TYPE "ReportReason";

-- DropEnum
DROP TYPE "ReportStatus";

-- DropEnum
DROP TYPE "ReportTargetType";

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "comments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
