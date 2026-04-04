import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCommentDto,
  ListCommentQueryDto,
  UpdateCommentDto,
} from './dto/create-comment.dto';
import { sanitizeRichText } from '../common/sanitization/content-sanitizer.util';
import { isSuperadmin } from '../auth/role.constants';

@Injectable()
export class CommentService {
  constructor(private readonly prisma: PrismaService) {}

  async findByPost(postId: string, query: ListCommentQueryDto) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: {
          postId,
          isApproved: true,
          parentId: null,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              role: true,
              profile: { select: { avatarUrl: true } },
            },
          },
          replies: {
            orderBy: { createdAt: 'asc' },
            include: {
              author: {
                select: {
                  id: true,
                  username: true,
                  role: true,
                  profile: { select: { avatarUrl: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.comment.count({ where: { postId, isApproved: true, parentId: null } }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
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
        select: { id: true, postId: true },
      });
      if (!parent || parent.postId !== postId) {
        throw new NotFoundException('Parent comment not found for this post');
      }
    }

    return this.prisma.comment.create({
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
      },
    });
  }

  async update(commentId: string, dto: UpdateCommentDto, userId: string, role: string) {
    const content = sanitizeRichText(dto.content);
    if (!content) {
      throw new BadRequestException('Comment content cannot be empty after sanitization');
    }

    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true, authorId: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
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
      select: { id: true, authorId: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.authorId !== userId && !isSuperadmin(role)) {
      throw new ForbiddenException('You cannot delete this comment');
    }

    await this.prisma.comment.delete({ where: { id: commentId } });
    return { message: 'Comment deleted successfully' };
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
