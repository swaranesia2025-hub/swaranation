import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthorListQueryDto, AuthorPostsQueryDto } from './dto/author-query.dto';

@Injectable()
export class AuthorService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuthors(query: AuthorListQueryDto) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit ?? 10)));
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      role: Role.AUTHOR,
    };

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [authors, totalAuthors, totalPosts] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          email: true,
          createdAt: true,
          _count: {
            select: {
              posts: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
      this.prisma.post.count({
        where: {
          author: {
            role: Role.AUTHOR,
          },
        },
      }),
    ]);

    return {
      data: authors.map((author) => ({
        id: author.id,
        username: author.username,
        email: author.email,
        joinedAt: author.createdAt,
        postCount: author._count.posts,
      })),
      meta: {
        page,
        limit,
        total: totalAuthors,
        totalPages: Math.ceil(totalAuthors / limit),
      },
      summary: {
        totalAuthors,
        totalPosts,
      },
    };
  }

  async getAuthorPosts(authorId: string, query: AuthorPostsQueryDto) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit ?? 10)));
    const skip = (page - 1) * limit;

    const author = await this.prisma.user.findFirst({
      where: {
        id: authorId,
        role: Role.AUTHOR,
      },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
        _count: {
          select: {
            posts: true,
          },
        },
      },
    });

    if (!author) {
      throw new NotFoundException('Author not found');
    }

    const where: Prisma.PostWhereInput = {
      authorId,
    };

    if (query.search?.trim()) {
      where.title = {
        contains: query.search.trim(),
        mode: 'insensitive',
      };
    }

    if (query.status) {
      where.status = query.status;
    }

    const [posts, total, publishedPosts, draftPosts] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          publishedAt: true,
          createdAt: true,
          views: true,
        },
      }),
      this.prisma.post.count({ where }),
      this.prisma.post.count({ where: { authorId, status: 'PUBLISHED' } }),
      this.prisma.post.count({ where: { authorId, status: 'DRAFT' } }),
    ]);

    return {
      author: {
        id: author.id,
        username: author.username,
        email: author.email,
        joinedAt: author.createdAt,
        totalPosts: author._count.posts,
      },
      data: posts,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      summary: {
        totalPosts: author._count.posts,
        publishedPosts,
        draftPosts,
      },
    };
  }
}
