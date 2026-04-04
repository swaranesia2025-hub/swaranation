import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ListPostQueryDto } from '../post/dto/create-post.dto';
import { PostService } from '../post/post.service';
import { TagAnalyticsQueryDto } from './dto/tag-query.dto';

type RawTagUsageRow = {
  day: Date | string;
  usageCount: bigint | number;
};

@Injectable()
export class TagService {
  constructor(
    private readonly postService: PostService,
    private readonly prisma: PrismaService,
  ) {}

  findBySlug(slug: string) {
    return this.postService.findTagBySlug(slug);
  }

  findPostsBySlug(slug: string, query: ListPostQueryDto) {
    return this.postService.findPublicArticlesByTagSlug(slug, query);
  }

  async findPopular(limit: number) {
    const take = Math.min(30, Math.max(1, Number(limit || 10)));

    const grouped = await this.prisma.postTag.groupBy({
      by: ['tagId'],
      where: {
        post: {
          status: 'PUBLISHED',
        },
      },
      _count: {
        tagId: true,
      },
      orderBy: {
        _count: {
          tagId: 'desc',
        },
      },
      take,
    });

    if (grouped.length === 0) {
      return [];
    }

    const tags = await this.prisma.tag.findMany({
      where: {
        id: {
          in: grouped.map((entry) => entry.tagId),
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    const tagsById = new Map(tags.map((tag) => [tag.id, tag]));

    return grouped
      .map((entry) => {
        const tag = tagsById.get(entry.tagId);

        if (!tag) {
          return null;
        }

        return {
          id: tag.id,
          name: tag.name,
          slug: tag.slug,
          postCount: entry._count.tagId,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }

  async getAnalytics(query: TagAnalyticsQueryDto) {
    const top = Math.min(30, Math.max(3, Number(query.top ?? 10)));
    const days = Math.min(180, Math.max(7, Number(query.days ?? 30)));

    const now = new Date();
    const windowStart = new Date(now);
    windowStart.setUTCDate(windowStart.getUTCDate() - days);
    windowStart.setUTCHours(0, 0, 0, 0);

    const previousWindowStart = new Date(windowStart);
    previousWindowStart.setUTCDate(previousWindowStart.getUTCDate() - days);

    const [totalTags, totalTaggedArticles, totalTagUsages, topTags, currentUsage, previousUsage, rawSeries] =
      await Promise.all([
        this.prisma.tag.count(),
        this.prisma.post.count({
          where: {
            status: 'PUBLISHED',
            postTags: {
              some: {},
            },
          },
        }),
        this.prisma.postTag.count({
          where: {
            post: {
              status: 'PUBLISHED',
            },
          },
        }),
        this.findPopular(top),
        this.prisma.postTag.count({
          where: {
            post: {
              status: 'PUBLISHED',
            },
            createdAt: {
              gte: windowStart,
              lt: now,
            },
          },
        }),
        this.prisma.postTag.count({
          where: {
            post: {
              status: 'PUBLISHED',
            },
            createdAt: {
              gte: previousWindowStart,
              lt: windowStart,
            },
          },
        }),
        this.prisma.$queryRaw<RawTagUsageRow[]>`
          SELECT DATE(pt."createdAt") AS "day", COUNT(*)::bigint AS "usageCount"
          FROM "post_tags" pt
          INNER JOIN "posts" p ON p."id" = pt."postId"
          WHERE p."status" = 'PUBLISHED' AND pt."createdAt" >= ${windowStart}
          GROUP BY DATE(pt."createdAt")
          ORDER BY DATE(pt."createdAt") ASC
        `,
      ]);

    const usageByDay = new Map<string, number>();
    for (const row of rawSeries) {
      const dateKey = (row.day instanceof Date ? row.day : new Date(row.day))
        .toISOString()
        .slice(0, 10);
      usageByDay.set(dateKey, Number(row.usageCount));
    }

    const series: Array<{ date: string; usageCount: number }> = [];
    for (let offset = 0; offset < days; offset += 1) {
      const bucketDate = new Date(windowStart);
      bucketDate.setUTCDate(windowStart.getUTCDate() + offset);
      const dateKey = bucketDate.toISOString().slice(0, 10);

      series.push({
        date: dateKey,
        usageCount: usageByDay.get(dateKey) ?? 0,
      });
    }

    const changePercent =
      previousUsage > 0 ? Number((((currentUsage - previousUsage) / previousUsage) * 100).toFixed(2)) : null;

    return {
      summary: {
        totalTags,
        totalTaggedArticles,
        totalTagUsages,
        mostPopularTag: topTags[0] ?? null,
      },
      topTags,
      distribution: topTags.map((tag) => ({
        ...tag,
        usageSharePercent:
          totalTagUsages > 0 ? Number(((tag.postCount / totalTagUsages) * 100).toFixed(2)) : 0,
      })),
      growth: {
        windowDays: days,
        currentUsageCount: currentUsage,
        previousUsageCount: previousUsage,
        changePercent,
        series,
      },
    };
  }
}
