import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InteractionService {
  constructor(private readonly prisma: PrismaService) {}

  async likePost(postId: string, userId: string) {
    await this.ensurePublishedPost(postId);

    await this.prisma.like.upsert({
      where: {
        userId_postId: {
          userId,
          postId,
        },
      },
      update: {},
      create: {
        userId,
        postId,
      },
    });

    return this.getInteractionSummary(postId, userId);
  }

  async unlikePost(postId: string, userId: string) {
    await this.ensurePublishedPost(postId);

    await this.prisma.like.deleteMany({
      where: {
        userId,
        postId,
      },
    });

    return this.getInteractionSummary(postId, userId);
  }

  async bookmarkPost(postId: string, userId: string) {
    await this.ensurePublishedPost(postId);

    await this.prisma.bookmark.upsert({
      where: {
        userId_postId: {
          userId,
          postId,
        },
      },
      update: {},
      create: {
        userId,
        postId,
      },
    });

    return this.getInteractionSummary(postId, userId);
  }

  async unbookmarkPost(postId: string, userId: string) {
    await this.ensurePublishedPost(postId);

    await this.prisma.bookmark.deleteMany({
      where: {
        userId,
        postId,
      },
    });

    return this.getInteractionSummary(postId, userId);
  }

  async getInteractionSummary(postId: string, userId: string) {
    await this.ensurePublishedPost(postId);

    const [likes, bookmarks, hasLiked, hasBookmarked] = await Promise.all([
      this.prisma.like.count({ where: { postId } }),
      this.prisma.bookmark.count({ where: { postId } }),
      this.prisma.like.findUnique({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
        select: { userId: true },
      }),
      this.prisma.bookmark.findUnique({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
        select: { userId: true },
      }),
    ]);

    return {
      postId,
      counts: {
        likes,
        bookmarks,
      },
      me: {
        liked: Boolean(hasLiked),
        bookmarked: Boolean(hasBookmarked),
      },
    };
  }

  async getMyBookmarks(userId: string, page = 1, limit = 10) {
    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safeLimit = Number.isFinite(limit)
      ? Math.min(50, Math.max(1, Math.floor(limit)))
      : 10;
    const skip = (safePage - 1) * safeLimit;

    const [rows, total] = await Promise.all([
      this.prisma.bookmark.findMany({
        where: {
          userId,
          post: {
            status: 'PUBLISHED',
          },
        },
        skip,
        take: safeLimit,
        orderBy: { createdAt: 'desc' },
        include: {
          post: {
            include: {
              author: {
                select: {
                  id: true,
                  username: true,
                },
              },
              postCategories: {
                include: {
                  category: {
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                    },
                  },
                },
              },
              _count: {
                select: {
                  comments: true,
                  likes: true,
                  bookmarks: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.bookmark.count({
        where: {
          userId,
          post: {
            status: 'PUBLISHED',
          },
        },
      }),
    ]);

    const data = rows.map(({ createdAt, post }) => {
      const categories = post.postCategories.map((entry) => entry.category);
      const category = categories[0] ?? null;
      const excerpt = this.buildExcerpt(post.content);

      return {
        ...post,
        categories,
        category,
        excerpt,
        bookmarkedAt: createdAt,
      };
    });

    return {
      data,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  private async ensurePublishedPost(postId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, status: true },
    });

    if (!post || post.status !== 'PUBLISHED') {
      throw new NotFoundException('Post not found');
    }
  }

  private buildExcerpt(content: string, maxLength = 190) {
    const plain = content
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (plain.length <= maxLength) {
      return plain;
    }

    return `${plain.slice(0, maxLength).trimEnd()}...`;
  }
}
