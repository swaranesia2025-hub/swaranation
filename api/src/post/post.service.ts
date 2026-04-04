import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePostDto, ListPostQueryDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { buildUniqueSlug, slugify } from '../common/utils/slug.util';
import {
  sanitizePlainText,
  sanitizeRichText,
} from '../common/sanitization/content-sanitizer.util';
import { isSuperadmin } from '../auth/role.constants';

const postInclude = {
  author: {
    select: {
      id: true,
      username: true,
      role: true,
      profile: { select: { avatarUrl: true } },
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
  _count: { select: { comments: true, likes: true, bookmarks: true } },
} satisfies Prisma.PostInclude;

const postListSelect = {
  id: true,
  title: true,
  slug: true,
  content: true,
  thumbnailUrl: true,
  tags: true,
  views: true,
  isFeatured: true,
  status: true,
  publishedAt: true,
  createdAt: true,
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
  _count: { select: { comments: true, likes: true, bookmarks: true } },
} satisfies Prisma.PostSelect;

type PostWithRelations = Prisma.PostGetPayload<{
  include: typeof postInclude;
}>;

type PostListRecord = Prisma.PostGetPayload<{
  select: typeof postListSelect;
}>;

type PostActorContext = {
  id: string;
  role: Role | string;
};

@Injectable()
export class PostService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublic(query: ListPostQueryDto) {
    return this.findWithFilter(query, true);
  }

  async findAdmin(query: ListPostQueryDto) {
    return this.findWithFilter(query, false);
  }

  async findPublicArticles(query: ListPostQueryDto) {
    return this.findArticleCards(query);
  }

  async findFeatured() {
    const featured = await this.prisma.post.findFirst({
      where: {
        status: 'PUBLISHED',
        isFeatured: true,
      },
      orderBy: [{ publishedAt: 'desc' }, { views: 'desc' }],
      include: postInclude,
    });

    if (featured) {
      return this.mapPostRecord(featured);
    }

    const fallback = await this.prisma.post.findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      include: postInclude,
    });

    if (!fallback) {
      throw new NotFoundException('Featured post not found');
    }

    return this.mapPostRecord(fallback);
  }

  async findTrending(limit: number) {
    const take = Math.min(20, Math.max(1, Number(limit || 5)));

    const data = await this.prisma.post.findMany({
      where: { status: 'PUBLISHED' },
      take,
      orderBy: [{ views: 'desc' }, { publishedAt: 'desc' }],
      include: postInclude,
    });

    return data.map((post) => this.mapPostRecord(post));
  }

  async findBySlug(slug: string) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.post.updateMany({
        where: { slug, status: 'PUBLISHED' },
        data: { views: { increment: 1 } },
      });

      if (updated.count === 0) {
        throw new NotFoundException('Post not found');
      }

      const post = await tx.post.findFirst({
        where: { slug, status: 'PUBLISHED' },
        include: postInclude,
      });

      if (!post) {
        throw new NotFoundException('Post not found');
      }

      return this.mapPostRecord(post);
    });
  }

  async checkSlugAvailability(value: string, excludedPostId?: string) {
    const slug = slugify(value);

    if (!slug) {
      throw new BadRequestException('Post slug cannot be empty');
    }

    const existing = await this.prisma.post.findUnique({
      where: { slug },
      select: { id: true },
    });

    const isCurrentPost = Boolean(excludedPostId && existing?.id === excludedPostId);
    const available = !existing || isCurrentPost;

    return {
      slug,
      available,
      suggestion: available ? null : await this.resolvePostSlug(slug, excludedPostId),
    };
  }

  async create(dto: CreatePostDto, authorId: string, actorRole: Role | string) {
    await this.ensureCategoryExists(dto.categoryId);

    const title = sanitizePlainText(dto.title, 180);
    const content = sanitizeRichText(dto.content);

    if (!content || content.length < 20) {
      throw new BadRequestException('Post content is too short after sanitization');
    }

    const status = dto.status ?? 'DRAFT';
    const slug = await this.resolvePostSlug(dto.slug ?? title);
    const isFeatured = dto.isFeatured === true;

    if (isFeatured && !isSuperadmin(actorRole)) {
      throw new ForbiddenException('Only SUPERADMIN can mark featured posts');
    }

    if (isFeatured) {
      await this.clearFeaturedFlag();
    }

    const created = await this.prisma.post.create({
      data: {
        title,
        slug,
        content,
        thumbnailUrl: dto.thumbnailUrl,
        authorId,
        tags: this.normalizeTags(dto.tags),
        status,
        isFeatured,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        postCategories: {
          create: [{ categoryId: dto.categoryId }],
        },
      },
      include: postInclude,
    });

    return this.mapPostRecord(created);
  }

  async update(id: string, dto: UpdatePostDto, actor: PostActorContext) {
    const existing = await this.prisma.post.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        status: true,
        isFeatured: true,
        authorId: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    this.assertCanManagePost(actor, existing.authorId);

    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }

    if (dto.isFeatured !== undefined && !isSuperadmin(actor.role)) {
      throw new ForbiddenException('Only SUPERADMIN can change featured status');
    }

    if (dto.isFeatured === true && !existing.isFeatured) {
      await this.clearFeaturedFlag(existing.id);
    }

    const data: Prisma.PostUpdateInput = {};

    if (dto.title) {
      data.title = sanitizePlainText(dto.title, 180);
    }

    if (dto.slug || dto.title) {
      const slugBase = dto.slug ?? dto.title ?? existing.slug;
      data.slug = await this.resolvePostSlug(slugBase, existing.id);
    }

    if (typeof dto.content === 'string') {
      const content = sanitizeRichText(dto.content);
      if (!content || content.length < 20) {
        throw new BadRequestException('Post content is too short after sanitization');
      }
      data.content = content;
    }

    if (dto.thumbnailUrl !== undefined) {
      data.thumbnailUrl = dto.thumbnailUrl;
    }

    if (dto.categoryId) {
      data.postCategories = {
        deleteMany: {},
        create: [{ categoryId: dto.categoryId }],
      };
    }

    if (dto.tags) {
      data.tags = this.normalizeTags(dto.tags);
    }

    if (dto.status) {
      data.status = dto.status;
      if (dto.status === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
        data.publishedAt = new Date();
      }
      if (dto.status === 'DRAFT') {
        data.publishedAt = null;
      }
    }

    if (dto.isFeatured !== undefined) {
      data.isFeatured = dto.isFeatured;
    }

    const updated = await this.prisma.post.update({
      where: { id },
      data,
      include: postInclude,
    });

    return this.mapPostRecord(updated);
  }

  async remove(id: string, actor: PostActorContext) {
    const exists = await this.prisma.post.findUnique({
      where: { id },
      select: { id: true, authorId: true },
    });

    if (!exists) {
      throw new NotFoundException('Post not found');
    }

    this.assertCanManagePost(actor, exists.authorId);

    await this.prisma.post.delete({ where: { id } });
    return { message: 'Post deleted successfully' };
  }

  private async findWithFilter(query: ListPostQueryDto, onlyPublished: boolean) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(30, Math.max(1, Number(query.limit ?? 10)));
    const skip = (page - 1) * limit;
    const where = this.buildWhereFilter(query, onlyPublished);
    const orderBy = this.buildOrderBy(query.sort);

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: postInclude,
      }),
      this.prisma.post.count({ where }),
    ]);

    return {
      data: data.map((post) => this.mapPostRecord(post)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async findArticleCards(query: ListPostQueryDto) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(30, Math.max(1, Number(query.limit ?? 10)));
    const skip = (page - 1) * limit;
    const where = this.buildWhereFilter(query, true);
    const orderBy = this.buildOrderBy(query.sort);

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: postListSelect,
      }),
      this.prisma.post.count({ where }),
    ]);

    return {
      data: data.map((post) => this.mapPostListRecord(post)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private buildWhereFilter(query: ListPostQueryDto, onlyPublished: boolean) {
    const where: Prisma.PostWhereInput = {};

    if (onlyPublished) {
      where.status = 'PUBLISHED';
    } else if (query.status) {
      where.status = query.status;
    }

    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { content: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (query.category?.trim()) {
      const category = query.category.trim();
      where.postCategories = {
        some: {
          category: {
            OR: [{ id: category }, { slug: category }],
          },
        },
      };
    }

    if (query.tag?.trim()) {
      where.tags = { has: query.tag.trim().toLowerCase() };
    }

    const selectedDate = this.parseDateFilter(query.date);
    if (selectedDate) {
      const nextDate = new Date(selectedDate);
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);

      where.publishedAt = {
        gte: selectedDate,
        lt: nextDate,
      };
    }

    return where;
  }

  private buildOrderBy(sort: ListPostQueryDto['sort']) {
    if (sort === 'trending') {
      return [
        { views: 'desc' },
        { publishedAt: 'desc' },
        { createdAt: 'desc' },
      ] satisfies Prisma.PostOrderByWithRelationInput[];
    }

    if (sort === 'oldest') {
      return [
        { publishedAt: 'asc' },
        { createdAt: 'asc' },
      ] satisfies Prisma.PostOrderByWithRelationInput[];
    }

    return [
      { publishedAt: 'desc' },
      { createdAt: 'desc' },
    ] satisfies Prisma.PostOrderByWithRelationInput[];
  }

  private normalizeTags(tags: string[] | undefined): string[] {
    if (!tags || tags.length === 0) {
      return [];
    }

    const normalized = tags
      .map((tag) => sanitizePlainText(tag, 30).toLowerCase())
      .filter(Boolean);

    return [...new Set(normalized)].slice(0, 12);
  }

  private parseDateFilter(value?: string): Date | null {
    if (!value) {
      return null;
    }

    const [yearRaw, monthRaw, dayRaw] = value.trim().split('-');
    const year = Number(yearRaw);
    const month = Number(monthRaw);
    const day = Number(dayRaw);

    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return null;
    }

    const parsed = new Date(Date.UTC(year, month - 1, day));
    const isValidDate =
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() + 1 === month &&
      parsed.getUTCDate() === day;

    return isValidDate ? parsed : null;
  }

  private assertCanManagePost(actor: PostActorContext, ownerId: string) {
    if (isSuperadmin(actor.role)) {
      return;
    }

    if (actor.id !== ownerId) {
      throw new ForbiddenException('You can only manage your own posts');
    }
  }

  private async ensureCategoryExists(categoryId: string) {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }
  }

  private async resolvePostSlug(base: string, excludedPostId?: string): Promise<string> {
    const candidate = slugify(base);
    if (!candidate) {
      throw new BadRequestException('Post slug cannot be empty');
    }

    const slug = await buildUniqueSlug(candidate, async (slugValue) => {
      const existing = await this.prisma.post.findUnique({
        where: { slug: slugValue },
        select: { id: true },
      });

      if (!existing) {
        return false;
      }

      if (excludedPostId && existing.id === excludedPostId) {
        return false;
      }

      return true;
    });

    if (!slug) {
      throw new ConflictException('Failed to generate unique slug');
    }

    return slug;
  }

  private async clearFeaturedFlag(excludePostId?: string) {
    const where: Prisma.PostWhereInput = { isFeatured: true };

    if (excludePostId) {
      where.id = { not: excludePostId };
    }

    await this.prisma.post.updateMany({
      where,
      data: { isFeatured: false },
    });
  }

  private mapPostRecord(post: PostWithRelations) {
    const { postCategories, ...rest } = post;
    const categories = postCategories.map((entry) => entry.category);
    const category = categories[0] ?? null;

    return {
      ...rest,
      categories,
      category,
      excerpt: this.buildExcerpt(post.content),
    };
  }

  private mapPostListRecord(post: PostListRecord) {
    const { postCategories, content, ...rest } = post;
    const categories = postCategories.map((entry) => entry.category);
    const category = categories[0] ?? null;

    return {
      ...rest,
      categories,
      category,
      excerpt: this.buildExcerpt(content),
    };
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
