import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCommentDto,
  ListCommentQueryDto,
  ListReplyQueryDto,
  UpdateCommentDto,
} from './dto/create-comment.dto';
import { sanitizeRichText } from '../common/sanitization/content-sanitizer.util';
import { isSuperadmin } from '../auth/role.constants';

@Injectable()
export class CommentService {
  constructor(private readonly prisma: PrismaService) {}

  async findByPost(postId: string, query: ListCommentQueryDto) {
    const limit = Math.min(20, Math.max(1, Number(query.limit ?? 10)));
    const cursor = query.cursor?.trim() || undefined;

    const where: Prisma.CommentWhereInput = {
      postId,
      isApproved: true,
      parentId: null,
    };

    const [rows, totalTopLevel, totalComments] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          author: {
            select: {
              id: true,
              username: true,
              role: true,
              profile: { select: { avatarUrl: true } },
            },
          },
          _count: {
            select: {
              replies: {
                where: {
                  isApproved: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.comment.count({ where }),
      this.prisma.comment.count({ where: { postId, isApproved: true } }),
    ]);

    const hasMore = rows.length > limit;
    const data = (hasMore ? rows.slice(0, limit) : rows).map((comment) =>
      this.toCommentResponse(comment, 0),
    );
    const nextCursor = hasMore ? data[data.length - 1]?.id ?? null : null;

    return {
      data,
      meta: {
        limit,
        hasMore,
        nextCursor,
        totalTopLevel,
        totalComments,
      },
    };
  }

  async findReplies(commentId: string, query: ListReplyQueryDto) {
    const parent = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        postId: true,
        isApproved: true,
        parentId: true,
        parent: {
          select: {
            parentId: true,
          },
        },
      },
    });

    if (!parent || !parent.isApproved) {
      throw new NotFoundException('Parent comment not found');
    }

    const parentDepth = this.getDepthFromParent(parent.parentId, parent.parent?.parentId ?? null);
    const depth = parentDepth + 1;
    if (depth > 2) {
      return {
        data: [],
        meta: {
          limit: Math.min(20, Math.max(1, Number(query.limit ?? 5))),
          hasMore: false,
          nextCursor: null,
          parentId: commentId,
          depth,
        },
      };
    }

    const limit = Math.min(20, Math.max(1, Number(query.limit ?? 5)));
    const cursor = query.cursor?.trim() || undefined;

    const rows = await this.prisma.comment.findMany({
      where: {
        postId: parent.postId,
        isApproved: true,
        parentId: parent.id,
      },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: {
        author: {
          select: {
            id: true,
            username: true,
            role: true,
            profile: { select: { avatarUrl: true } },
          },
        },
        _count: {
          select: {
            replies: {
              where: {
                isApproved: true,
              },
            },
          },
        },
      },
    });

    const hasMore = rows.length > limit;
    const data = (hasMore ? rows.slice(0, limit) : rows).map((comment) =>
      this.toCommentResponse(comment, depth),
    );
    const nextCursor = hasMore ? data[data.length - 1]?.id ?? null : null;

    return {
      data,
      meta: {
        limit,
        hasMore,
        nextCursor,
        parentId: commentId,
        depth,
      },
    };
  }

  async create(postId: string, dto: CreateCommentDto, userId: string) {
    await this.ensurePostExists(postId);
    const content = sanitizeRichText(dto.content);

    if (!content) {
      throw new BadRequestException('Comment content cannot be empty after sanitization');
    }

    if (dto.parentId) {
      const parent = await this.prisma.comment.findUnique({
        where: { id: dto.parentId },
        select: {
          id: true,
          postId: true,
          isApproved: true,
          isDeleted: true,
          parentId: true,
          parent: {
            select: {
              parentId: true,
            },
          },
        },
      });

      if (!parent || parent.postId !== postId || !parent.isApproved) {
        throw new NotFoundException('Parent comment not found for this post');
      }

      if (parent.isDeleted) {
        throw new BadRequestException('Cannot reply to deleted comment');
      }

      const parentDepth = this.getDepthFromParent(parent.parentId, parent.parent?.parentId ?? null);
      if (parentDepth >= 2) {
        throw new BadRequestException('Maximum reply depth is 2 levels');
      }
    }

    const created = await this.prisma.comment.create({
      data: {
        postId,
        authorId: userId,
        parentId: dto.parentId,
        content,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            role: true,
            profile: { select: { avatarUrl: true } },
          },
        },
        _count: {
          select: {
            replies: {
              where: {
                isApproved: true,
              },
            },
          },
        },
      },
    });

    const parent = created.parentId
      ? await this.prisma.comment.findUnique({
          where: { id: created.parentId },
          select: {
            parentId: true,
            parent: {
              select: {
                parentId: true,
              },
            },
          },
        })
      : null;

    const depth = created.parentId
      ? this.getDepthFromParent(parent?.parentId ?? null, parent?.parent?.parentId ?? null) + 1
      : 0;

    return this.toCommentResponse(created, depth);
  }

  async update(commentId: string, dto: UpdateCommentDto, userId: string, role: string) {
    const content = sanitizeRichText(dto.content);
    if (!content) {
      throw new BadRequestException('Comment content cannot be empty after sanitization');
    }

    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true, authorId: true, isDeleted: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.isDeleted) {
      throw new BadRequestException('Deleted comment cannot be updated');
    }

    if (comment.authorId !== userId && !isSuperadmin(role)) {
      throw new ForbiddenException('You cannot update this comment');
    }

    return this.prisma.comment.update({
      where: { id: commentId },
      data: { content },
    });
  }

  async remove(commentId: string, userId: string, role: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true, authorId: true, isDeleted: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.isDeleted) {
      return { message: 'Comment deleted successfully' };
    }

    if (comment.authorId !== userId && !isSuperadmin(role)) {
      throw new ForbiddenException('You cannot delete this comment');
    }

    await this.prisma.comment.update({
      where: { id: commentId },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return { message: 'Comment deleted successfully' };
  }

  private getDepthFromParent(parentId: string | null, grandParentId: string | null) {
    if (!parentId) return 0;
    if (!grandParentId) return 1;
    return 2;
  }

  private toCommentResponse(
    comment: {
      id: string;
      postId: string;
      parentId: string | null;
      content: string;
      authorId: string;
      isDeleted: boolean;
      createdAt: Date;
      author: {
        id: string;
        username: string;
        role: string;
        profile: {
          avatarUrl: string | null;
        } | null;
      };
      _count?: {
        replies?: number;
      };
    },
    depth: number,
  ) {
    return {
      id: comment.id,
      articleId: comment.postId,
      parentId: comment.parentId,
      userId: comment.authorId,
      content: comment.isDeleted ? '[Komentar dihapus]' : comment.content,
      isDeleted: comment.isDeleted,
      createdAt: comment.createdAt,
      depth,
      replyCount: comment._count?.replies ?? 0,
      author: comment.author,
    };
  }

  private async ensurePostExists(postId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }
  }
}
