import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { isSuperadmin } from '../auth/role.constants';
import {
  sanitizePlainText,
  sanitizeRichText,
} from '../common/sanitization/content-sanitizer.util';
import { buildUniqueSlug, slugify } from '../common/utils/slug.util';
import { PrismaService } from '../prisma/prisma.service';
import {
  AddEventArticleDto,
  AddEventImagesDto,
  CreateEventDto,
  ListEventQueryDto,
  UpdateEventDto,
} from './dto/event.dto';

const EVENT_IMAGE_LIMIT = 20;

const eventListSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  coverImage: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      images: true,
      eventArticles: true,
    },
  },
} satisfies Prisma.EventSelect;

const relatedArticleSelect = {
  id: true,
  title: true,
  slug: true,
  content: true,
  thumbnailUrl: true,
  status: true,
  publishedAt: true,
  createdAt: true,
  author: {
    select: {
      id: true,
      username: true,
      profile: {
        select: {
          fullName: true,
          avatarUrl: true,
        },
      },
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
} satisfies Prisma.PostSelect;

type EventListRecord = Prisma.EventGetPayload<{
  select: typeof eventListSelect;
}>;

type RelatedArticleRecord = Prisma.PostGetPayload<{
  select: typeof relatedArticleSelect;
}>;

@Injectable()
export class EventService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListEventQueryDto, actorRole?: Role | string | null) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(24, Math.max(1, Number(query.limit ?? 12)));
    const skip = (page - 1) * limit;
    const actorIsSuperadmin = isSuperadmin(actorRole);

    const where: Prisma.EventWhereInput = {};

    if (!actorIsSuperadmin) {
      where.isPublished = true;
    } else if (query.status === 'published') {
      where.isPublished = true;
    } else if (query.status === 'draft') {
      where.isPublished = false;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }],
        select: eventListSelect,
      }),
      this.prisma.event.count({ where }),
    ]);

    return {
      data: data.map((event) => this.mapEventSummary(event)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findBySlug(slug: string, actorRole?: Role | string | null) {
    const actorIsSuperadmin = isSuperadmin(actorRole);

    const event = await this.prisma.event.findFirst({
      where: {
        slug,
        ...(actorIsSuperadmin ? {} : { isPublished: true }),
      },
      include: {
        images: {
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        },
        eventArticles: {
          where: actorIsSuperadmin
            ? undefined
            : {
                article: {
                  status: 'PUBLISHED',
                },
              },
          include: {
            article: {
              select: relatedArticleSelect,
            },
          },
          orderBy: [{ createdAt: 'desc' }],
        },
        _count: {
          select: {
            images: true,
            eventArticles: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    return {
      ...this.mapEventSummary(event),
      images: event.images.map((image) => ({
        id: image.id,
        eventId: image.eventId,
        imageUrl: image.imageUrl,
        caption: image.caption,
        order: image.order,
        createdAt: image.createdAt,
      })),
      articles: event.eventArticles.map((relation) => ({
        id: relation.id,
        eventId: relation.eventId,
        articleId: relation.articleId,
        createdAt: relation.createdAt,
        article: this.mapRelatedArticle(relation.article),
      })),
    };
  }

  async create(dto: CreateEventDto) {
    const title = sanitizePlainText(dto.title, 180);
    const description = sanitizeRichText(dto.description);

    if (!description || description.length < 10) {
      throw new BadRequestException('Event description is too short after sanitization');
    }

    const slug = await this.resolveEventSlug(dto.slug ?? title);

    const created = await this.prisma.event.create({
      data: {
        title,
        slug,
        description,
        coverImage: dto.coverImage,
        isPublished: dto.isPublished ?? false,
      },
      select: eventListSelect,
    });

    return this.mapEventSummary(created);
  }

  async update(id: string, dto: UpdateEventDto) {
    const existing = await this.prisma.event.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        title: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Event not found');
    }

    const data: Prisma.EventUpdateInput = {};

    if (dto.title !== undefined) {
      data.title = sanitizePlainText(dto.title, 180);
    }

    if (dto.description !== undefined) {
      const description = sanitizeRichText(dto.description);
      if (!description || description.length < 10) {
        throw new BadRequestException('Event description is too short after sanitization');
      }
      data.description = description;
    }

    if (dto.coverImage !== undefined) {
      data.coverImage = dto.coverImage;
    }

    if (dto.isPublished !== undefined) {
      data.isPublished = dto.isPublished;
    }

    if (dto.slug !== undefined || dto.title !== undefined) {
      const slugBase = dto.slug ?? dto.title ?? existing.slug;
      data.slug = await this.resolveEventSlug(slugBase, id);
    }

    const updated = await this.prisma.event.update({
      where: { id },
      data,
      select: eventListSelect,
    });

    return this.mapEventSummary(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.event.findUnique({
      where: { id },
      select: {
        id: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Event not found');
    }

    await this.prisma.event.delete({ where: { id } });

    return { message: 'Event deleted successfully' };
  }

  async addImages(eventId: string, dto: AddEventImagesDto) {
    await this.ensureEventExists(eventId);

    const currentCount = await this.prisma.eventImage.count({ where: { eventId } });
    if (currentCount + dto.images.length > EVENT_IMAGE_LIMIT) {
      throw new BadRequestException(`Maximum ${EVENT_IMAGE_LIMIT} images allowed per event`);
    }

    const maxOrder = await this.prisma.eventImage.aggregate({
      where: { eventId },
      _max: { order: true },
    });

    let nextOrder = (maxOrder._max.order ?? -1) + 1;

    const createdImages = await this.prisma.$transaction(
      dto.images.map((item) => {
        const fallbackOrder = nextOrder;
        nextOrder += 1;

        return this.prisma.eventImage.create({
          data: {
            eventId,
            imageUrl: item.imageUrl,
            caption: this.normalizeCaption(item.caption),
            order: item.order ?? fallbackOrder,
          },
        });
      }),
    );

    return {
      data: createdImages,
      total: currentCount + createdImages.length,
      maxAllowed: EVENT_IMAGE_LIMIT,
    };
  }

  async removeImage(imageId: string) {
    const existing = await this.prisma.eventImage.findUnique({
      where: { id: imageId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Event image not found');
    }

    await this.prisma.eventImage.delete({ where: { id: imageId } });
    return { message: 'Event image deleted successfully' };
  }

  async addArticle(eventId: string, dto: AddEventArticleDto) {
    await this.ensureEventExists(eventId);

    const article = await this.prisma.post.findUnique({
      where: { id: dto.articleId },
      select: { id: true },
    });

    if (!article) {
      throw new NotFoundException('Article not found');
    }

    try {
      const created = await this.prisma.eventArticle.create({
        data: {
          eventId,
          articleId: dto.articleId,
        },
      });

      return created;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Article already linked to this event');
      }

      throw error;
    }
  }

  async removeArticle(id: string) {
    const existing = await this.prisma.eventArticle.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Event article relation not found');
    }

    await this.prisma.eventArticle.delete({ where: { id } });

    return { message: 'Event article relation deleted successfully' };
  }

  private mapEventSummary(event: EventListRecord) {
    return {
      id: event.id,
      title: event.title,
      slug: event.slug,
      description: event.description,
      shortDescription: this.buildExcerpt(event.description, 190),
      coverImage: event.coverImage,
      isPublished: event.isPublished,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      articleCount: event._count.eventArticles,
      imageCount: event._count.images,
    };
  }

  private mapRelatedArticle(article: RelatedArticleRecord) {
    const category = article.postCategories[0]?.category ?? null;
    const { profile, ...author } = article.author;

    return {
      id: article.id,
      title: article.title,
      slug: article.slug,
      excerpt: this.buildExcerpt(article.content),
      thumbnailUrl: article.thumbnailUrl,
      status: article.status,
      publishedAt: article.publishedAt,
      createdAt: article.createdAt,
      category,
      author: {
        ...author,
        fullName: profile?.fullName?.trim() || author.username,
        avatarUrl: profile?.avatarUrl ?? null,
      },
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

  private normalizeCaption(value?: string) {
    if (!value) {
      return null;
    }

    const normalized = sanitizePlainText(value, 160);
    return normalized || null;
  }

  private async ensureEventExists(eventId: string) {
    const existing = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Event not found');
    }
  }

  private async resolveEventSlug(base: string, excludedEventId?: string) {
    const normalized = slugify(base);

    if (!normalized) {
      throw new BadRequestException('Event slug cannot be empty');
    }

    const slug = await buildUniqueSlug(normalized, async (value) => {
      const existing = await this.prisma.event.findUnique({
        where: { slug: value },
        select: { id: true },
      });

      if (!existing) {
        return false;
      }

      if (excludedEventId && existing.id === excludedEventId) {
        return false;
      }

      return true;
    });

    if (!slug) {
      throw new ConflictException('Failed to generate unique event slug');
    }

    return slug;
  }
}
