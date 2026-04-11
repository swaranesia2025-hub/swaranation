import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  OnModuleDestroy,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import IORedis from 'ioredis';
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
      profile: { select: { fullName: true, avatarUrl: true } },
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
  postTags: {
    include: {
      tag: {
        select: {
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
  views: true,
  isFeatured: true,
  status: true,
  publishedAt: true,
  createdAt: true,
  author: {
    select: {
      id: true,
      username: true,
      profile: { select: { fullName: true, avatarUrl: true } },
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
  postTags: {
    include: {
      tag: {
        select: {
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

type TrackViewInput = {
  userId?: string | null;
  ipAddress: string;
  userAgent?: string | null;
};

type TrackViewResult = {
  counted: boolean;
  cooldownSeconds: number;
  reason?: 'cooldown' | 'bot_filtered';
};

type PostViewStatsRow = {
  postId: string;
  uniqueViews: bigint | number;
  viewEvents: bigint | number;
};

const DEFAULT_VIEW_COOLDOWN_SECONDS = 20 * 60;
const MIN_VIEW_COOLDOWN_SECONDS = 60;
const MAX_VIEW_COOLDOWN_SECONDS = 2 * 60 * 60;
const VIEW_COOLDOWN_MEMORY_MAX_KEYS = 50_000;

@Injectable()
export class PostService implements OnModuleDestroy {
  private readonly viewCooldownSeconds: number;
  private readonly redisClient: IORedis | null;
  private readonly inMemoryViewCooldown = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.viewCooldownSeconds = this.resolveViewCooldownSeconds();

    const redisUrl =
      (this.configService.get<string>('VIEWS_REDIS_URL') ??
        this.configService.get<string>('REDIS_URL') ??
        '').trim();

    this.redisClient = redisUrl
      ? new IORedis(redisUrl, {
          maxRetriesPerRequest: null,
          enableReadyCheck: false,
          lazyConnect: true,
        })
      : null;
  }

  async onModuleDestroy() {
    if (!this.redisClient) {
      return;
    }

    try {
      await this.redisClient.quit();
    } catch {
      this.redisClient.disconnect();
    }
  }

  async findPublic(query: ListPostQueryDto) {
    return this.findWithFilter(query, true);
  }

  async findAdmin(query: ListPostQueryDto) {
    return this.findWithFilter(query, false);
  }

  async findPublicArticles(query: ListPostQueryDto) {
    return this.findArticleCards(query);
  }

  async findTagBySlug(slug: string) {
    const normalizedSlug = this.normalizeTagSlug(slug);

    if (!normalizedSlug) {
      throw new NotFoundException('Tag not found');
    }

    const tag = await this.prisma.tag.findUnique({
      where: { slug: normalizedSlug },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: {
          select: {
            postTags: true,
          },
        },
      },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return {
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      postCount: tag._count.postTags,
    };
  }

  async findPublicArticlesByTagSlug(slug: string, query: ListPostQueryDto) {
    const tag = await this.findTagBySlug(slug);
    const listing = await this.findArticleCards(query, tag.slug);

    return {
      tag,
      ...listing,
    };
  }

  async findFeatured() {
    const featured = await this.prisma.withRetry(() =>
      this.prisma.post.findFirst({
        where: {
          status: 'PUBLISHED',
          isFeatured: true,
        },
        orderBy: [{ publishedAt: 'desc' }, { views: 'desc' }],
        include: postInclude,
      }),
    );

    if (featured) {
      return this.mapPostRecord(featured);
    }

    const fallback = await this.prisma.withRetry(() =>
      this.prisma.post.findFirst({
        where: { status: 'PUBLISHED' },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        include: postInclude,
      }),
    );

    if (!fallback) {
      throw new NotFoundException('Featured post not found');
    }

    return this.mapPostRecord(fallback);
  }

  async findTrending(limit: number) {
    const take = Math.min(20, Math.max(1, Number(limit || 5)));
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const data = await this.prisma.withRetry(() =>
      this.prisma.post.findMany({
        where: {
          status: 'PUBLISHED',
          publishedAt: {
            gte: sevenDaysAgo,
          },
        },
        take,
        orderBy: [{ views: 'desc' }, { publishedAt: 'desc' }],
        select: postListSelect,
      }),
    );

    return data.map((post) => this.mapPostListRecord(post, true));
  }

  async findBySlug(slug: string) {
    const post = await this.prisma.withRetry(() =>
      this.prisma.post.findFirst({
        where: { slug, status: 'PUBLISHED' },
        include: postInclude,
      }),
    );

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    return this.mapPostRecord(post);
  }

  async getPreview(id: string, actor: PostActorContext) {
    const post = await this.prisma.withRetry(() =>
      this.prisma.post.findUnique({
        where: { id },
        include: postInclude,
      }),
    );

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    this.assertCanManagePost(actor, post.authorId);

    return this.mapPostRecord(post);
  }

  async trackArticleView(postId: string, input: TrackViewInput): Promise<TrackViewResult> {
    const post = await this.prisma.post.findFirst({
      where: {
        id: postId,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
        views: true,
      },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    if (this.isBotUserAgent(input.userAgent)) {
      return {
        counted: false,
        cooldownSeconds: this.viewCooldownSeconds,
        reason: 'bot_filtered',
      };
    }

    const { ipHash, userAgentHash, fingerprintHash } = this.buildViewIdentity(postId, input);
    const cooldownKey = `post:view:${postId}:${fingerprintHash}`;
    const acquired = await this.tryAcquireViewCooldown(cooldownKey);

    if (!acquired) {
      return {
        counted: false,
        cooldownSeconds: this.viewCooldownSeconds,
        reason: 'cooldown',
      };
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        const updated = await tx.post.updateMany({
          where: {
            id: postId,
            status: 'PUBLISHED',
          },
          data: {
            views: { increment: 1 },
          },
        });

        if (updated.count === 0) {
          throw new NotFoundException('Post not found');
        }

        await tx.articleView.create({
          data: {
            postId,
            userId: input.userId ?? null,
            ipHash,
            userAgentHash,
            fingerprintHash,
          },
        });
        
        return true;
      });

      return {
        counted: true,
        cooldownSeconds: this.viewCooldownSeconds,
      };
    } catch (error) {
      await this.releaseViewCooldown(cooldownKey);
      throw error;
    }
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
    const normalizedTags = this.normalizeTags(dto.tags);
    const actorIsSuperadmin = isSuperadmin(actorRole);

    if (!content || content.length < 20) {
      throw new BadRequestException('Post content is too short after sanitization');
    }

    const status = actorIsSuperadmin ? (dto.status ?? 'DRAFT') : 'DRAFT';
    const slug = await this.resolvePostSlug(dto.slug ?? title);
    const isFeatured = dto.isFeatured === true;

    if (isFeatured && !actorIsSuperadmin) {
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
        status,
        isFeatured,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        postCategories: {
          create: [{ categoryId: dto.categoryId }],
        },
        postTags: {
          create: this.buildPostTagCreateInput(normalizedTags),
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
    const actorIsSuperadmin = isSuperadmin(actor.role);

    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }

    if (dto.isFeatured !== undefined && !actorIsSuperadmin) {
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

    if (dto.tags !== undefined) {
      const normalizedTags = this.normalizeTags(dto.tags);
      data.postTags = {
        deleteMany: {},
        create: this.buildPostTagCreateInput(normalizedTags),
      };
    }

    if (actorIsSuperadmin) {
      if (dto.status) {
        data.status = dto.status;
        if (dto.status === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
          data.publishedAt = new Date();
        }
        if (dto.status === 'DRAFT') {
          data.publishedAt = null;
        }
      }
    } else {
      data.status = 'DRAFT';
      data.publishedAt = null;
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
    if (!isSuperadmin(actor.role)) {
      throw new ForbiddenException('Only SUPERADMIN can delete posts');
    }

    const exists = await this.prisma.post.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException('Post not found');
    }

    await this.prisma.post.delete({ where: { id } });
    return { message: 'Post deleted successfully' };
  }

  private async findWithFilter(
    query: ListPostQueryDto,
    onlyPublished: boolean,
    forcedTagSlug?: string,
  ) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(30, Math.max(1, Number(query.limit ?? 10)));
    const skip = (page - 1) * limit;
    const where = this.buildWhereFilter(query, onlyPublished, forcedTagSlug);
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

    let mappedData = data.map((post) => this.mapPostRecord(post, onlyPublished));

    if (!onlyPublished && mappedData.length > 0) {
      const postIds = data.map((post) => post.id);

      const viewStatsRows = await this.prisma.$queryRaw<PostViewStatsRow[]>`
        SELECT
          "postId",
          COUNT(DISTINCT "fingerprintHash")::bigint AS "uniqueViews",
          COUNT(*)::bigint AS "viewEvents"
        FROM "article_views"
        WHERE "postId" IN (${Prisma.join(postIds)})
        GROUP BY "postId"
      `;

      const viewStatsByPostId = new Map(
        viewStatsRows.map((row) => [
          row.postId,
          {
            uniqueViews: Number(row.uniqueViews),
            viewEvents: Number(row.viewEvents),
          },
        ]),
      );

      mappedData = mappedData.map((post) => {
        const stats = viewStatsByPostId.get(post.id);

        return {
          ...post,
          uniqueViews: stats?.uniqueViews ?? 0,
          viewEvents: stats?.viewEvents ?? 0,
        };
      });
    }

    return {
      data: mappedData,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private async findArticleCards(query: ListPostQueryDto, forcedTagSlug?: string) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(30, Math.max(1, Number(query.limit ?? 10)));
    const skip = (page - 1) * limit;
    const where = this.buildWhereFilter(query, true, forcedTagSlug);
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
      data: data.map((post) => this.mapPostListRecord(post, true)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private buildWhereFilter(
    query: ListPostQueryDto,
    onlyPublished: boolean,
    forcedTagSlug?: string,
  ) {
    const where: Prisma.PostWhereInput = {};

    if (onlyPublished) {
      where.status = 'PUBLISHED';
    } else if (query.status) {
      where.status = query.status;
    }

    if (query.search?.trim()) {
      const q = query.search.trim();
      const qSlug = this.normalizeTagSlug(q);
      const tagOr: Prisma.TagWhereInput[] = [
        { name: { contains: q, mode: 'insensitive' } },
      ];

      if (qSlug) {
        tagOr.push({ slug: qSlug });
        tagOr.push({ slug: { contains: qSlug, mode: 'insensitive' } });
      }

      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        {
          postCategories: {
            some: {
              category: {
                name: { contains: q, mode: 'insensitive' },
              },
            },
          },
        },
        {
          postTags: {
            some: {
              tag: {
                OR: tagOr,
              },
            },
          },
        },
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

    const requestedTagSlug = forcedTagSlug ?? this.normalizeTagSlug(query.tag);
    if (requestedTagSlug) {
      where.postTags = {
        some: {
          tag: {
            slug: requestedTagSlug,
          },
        },
      };
    }

    const selectedDate = this.parseDateFilter(query.date);
    if (selectedDate) {
      const [start, nextDate] = selectedDate;

      where.publishedAt = {
        gte: start,
        lt: nextDate,
      };
    } else if (query.sort === 'trending') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      where.publishedAt = {
        gte: sevenDaysAgo,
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

  private normalizeTags(
    tags: string[] | undefined,
  ): Array<{ name: string; slug: string }> {
    if (!tags || tags.length === 0) {
      return [];
    }

    const unique = new Map<string, { name: string; slug: string }>();

    for (const rawTag of tags) {
      const name = sanitizePlainText(rawTag, 30)
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();

      if (!name) {
        continue;
      }

      const slug = slugify(name);
      if (!slug || unique.has(slug)) {
        continue;
      }

      unique.set(slug, { name, slug });

      if (unique.size >= 12) {
        break;
      }
    }

    return [...unique.values()];
  }

  private buildPostTagCreateInput(tags: Array<{ name: string; slug: string }>) {
    return tags.map((tag) => ({
      tag: {
        connectOrCreate: {
          where: { slug: tag.slug },
          create: {
            name: tag.name,
            slug: tag.slug,
          },
        },
      },
    }));
  }

  private normalizeTagSlug(value?: string): string {
    if (!value) {
      return '';
    }

    return slugify(sanitizePlainText(value, 60));
  }

  private parseDateOnly(value?: string): Date | null {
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

  private parseDateFilter(value?: string): [Date, Date] | null {
    if (!value) {
      return null;
    }

    const parts = value.trim().split(',');
    
    if (parts.length === 1) {
      const dt = this.parseDateOnly(parts[0]);
      if (!dt) return null;
      const nextDate = new Date(dt);
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);
      return [dt, nextDate];
    } else if (parts.length === 2) {
      const start = this.parseDateOnly(parts[0]);
      const end = this.parseDateOnly(parts[1]);
      if (!start || !end) return null;
      
      const nextDate = new Date(end);
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);
      return [start, nextDate];
    }

    return null;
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

  private mapPostRecord(post: PostWithRelations, isPublic = true) {
    const { postCategories, postTags, views, _count, ...rest } = post;
    const categories = postCategories.map((entry) => entry.category);
    const category = categories[0] ?? null;
    const tags = postTags.map((entry) => entry.tag.name).sort((a, b) =>
      a.localeCompare(b),
    );
    const { profile, ...author } = rest.author;

    const base = {
      ...rest,
      tags,
      author: {
        ...author,
        fullName: profile?.fullName?.trim() || author.username,
        avatarUrl: profile?.avatarUrl ?? null,
      },
      categories,
      category,
      excerpt: this.buildExcerpt(post.content),
      _count: {
        comments: _count?.comments ?? 0,
      },
    };

    if (isPublic) {
      return base;
    }

    return {
      ...base,
      views,
      _count: {
        ...base._count,
        likes: _count?.likes ?? 0,
        bookmarks: _count?.bookmarks ?? 0,
      },
    };
  }

  private mapPostListRecord(post: PostListRecord, isPublic = true) {
    const { postCategories, postTags, content, views, ...rest } = post;
    const categories = postCategories.map((entry) => entry.category);
    const category = categories[0] ?? null;
    const tags = postTags.map((entry) => entry.tag.name).sort((a, b) =>
      a.localeCompare(b),
    );
    const { profile, ...author } = rest.author;

    const base = {
      ...rest,
      tags,
      author: {
        ...author,
        fullName: profile?.fullName?.trim() || author.username,
        avatarUrl: profile?.avatarUrl ?? null,
      },
      categories,
      category,
      excerpt: this.buildExcerpt(content),
      _count: {
        comments: (post as any)._count?.comments ?? 0,
      },
    };

    if (isPublic) {
      return base;
    }

    return {
      ...base,
      views,
      _count: {
        ...base._count,
        likes: (post as any)._count?.likes ?? 0,
        bookmarks: (post as any)._count?.bookmarks ?? 0,
      },
    };
  }

  private buildExcerpt(content: string, maxLength = 190) {
    let plain = '';
    
    try {
      if (content.trim().startsWith('{')) {
        const parsed = JSON.parse(content);
        
        const extractText = (node: any): string => {
          if (!node) return '';
          if (node.type === 'text' && typeof node.text === 'string') {
            return node.text;
          }
          if (Array.isArray(node.content)) {
            return node.content.map(extractText).join(' ');
          }
          if (Array.isArray(node)) {
            return node.map(extractText).join(' ');
          }
          return '';
        };
        
        plain = extractText(parsed);
      } else {
        plain = content.replace(/<[^>]*>/g, ' ');
      }
    } catch {
      plain = content.replace(/<[^>]*>/g, ' ');
    }

    plain = plain
      .replace(/\s+/g, ' ')
      .trim();

    if (plain.length <= maxLength) {
      return plain;
    }

    return `${plain.slice(0, maxLength).trimEnd()}...`;
  }

  private resolveViewCooldownSeconds() {
    const raw = Number(this.configService.get<string>('POST_VIEW_COOLDOWN_SECONDS') ?? '');

    if (!Number.isFinite(raw) || raw <= 0) {
      return DEFAULT_VIEW_COOLDOWN_SECONDS;
    }

    return Math.min(
      MAX_VIEW_COOLDOWN_SECONDS,
      Math.max(MIN_VIEW_COOLDOWN_SECONDS, Math.floor(raw)),
    );
  }

  private normalizeIpAddress(ipAddress: string) {
    const raw = String(ipAddress ?? '').trim().toLowerCase();
    if (!raw) {
      return 'unknown';
    }

    return raw.replace(/^::ffff:/, '');
  }

  private normalizeUserAgent(userAgent?: string | null) {
    if (!userAgent) {
      return null;
    }

    const normalized = userAgent.trim().toLowerCase().slice(0, 512);
    return normalized || null;
  }

  private hashValue(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private isBotUserAgent(userAgent?: string | null) {
    const normalized = this.normalizeUserAgent(userAgent);
    if (!normalized) {
      return false;
    }

    return /(bot|crawler|spider|headless|preview|facebookexternalhit|slurp|lighthouse|monitor)/i.test(
      normalized,
    );
  }

  private buildViewIdentity(postId: string, input: TrackViewInput) {
    const normalizedIp = this.normalizeIpAddress(input.ipAddress);
    const normalizedUserAgent = this.normalizeUserAgent(input.userAgent);
    const normalizedUserId = String(input.userId ?? '').trim() || null;

    const ipHash = this.hashValue(normalizedIp);
    const userAgentHash = normalizedUserAgent ? this.hashValue(normalizedUserAgent) : null;
    const actorFingerprint = normalizedUserId ? `u:${normalizedUserId}` : `g:${ipHash}`;

    const fingerprintHash = this.hashValue(
      [postId, actorFingerprint, ipHash, userAgentHash ?? 'ua:na'].join('|'),
    );

    return {
      ipHash,
      userAgentHash,
      fingerprintHash,
    };
  }

  private cleanupViewCooldownMemory() {
    if (this.inMemoryViewCooldown.size <= VIEW_COOLDOWN_MEMORY_MAX_KEYS) {
      return;
    }

    const now = Date.now();
    for (const [key, expiresAt] of this.inMemoryViewCooldown.entries()) {
      if (expiresAt <= now) {
        this.inMemoryViewCooldown.delete(key);
      }
    }

    if (this.inMemoryViewCooldown.size <= VIEW_COOLDOWN_MEMORY_MAX_KEYS) {
      return;
    }

    let removed = 0;
    for (const key of this.inMemoryViewCooldown.keys()) {
      this.inMemoryViewCooldown.delete(key);
      removed += 1;

      if (this.inMemoryViewCooldown.size <= VIEW_COOLDOWN_MEMORY_MAX_KEYS || removed >= 2000) {
        break;
      }
    }
  }

  private async tryAcquireViewCooldown(cooldownKey: string) {
    if (this.redisClient) {
      try {
        const result = await this.redisClient.set(
          cooldownKey,
          '1',
          'EX',
          this.viewCooldownSeconds,
          'NX',
        );

        if (result === 'OK') {
          return true;
        }

        if (result === null) {
          return false;
        }
      } catch {
        // Fallback to memory cache when Redis is unavailable.
      }
    }

    const now = Date.now();
    const currentExpiry = this.inMemoryViewCooldown.get(cooldownKey);

    if (currentExpiry && currentExpiry > now) {
      return false;
    }

    this.inMemoryViewCooldown.set(cooldownKey, now + this.viewCooldownSeconds * 1000);
    this.cleanupViewCooldownMemory();
    return true;
  }

  private async releaseViewCooldown(cooldownKey: string) {
    if (this.redisClient) {
      try {
        await this.redisClient.del(cooldownKey);
      } catch {
        // Ignore cleanup errors.
      }
    }

    this.inMemoryViewCooldown.delete(cooldownKey);
  }
}
