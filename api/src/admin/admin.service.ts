import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PostService } from '../post/post.service';
import {
  AdminCreateUserDto,
  AdminCreatePostDto,
  AdminPostQueryDto,
  AdminUpdatePostDto,
  BanUserDto,
  UpdateUserRoleDto,
  UserQueryDto,
} from './dto';

const BCRYPT_ROUNDS = 10;

const ADMIN_CREATE_USER_SELECT = {
  id: true,
  email: true,
  username: true,
  role: true,
  isBanned: true,
  bannedReason: true,
  createdAt: true,
  updatedAt: true,
  profile: {
    select: {
      fullName: true,
      avatarUrl: true,
      bio: true,
    },
  },
} as const;

type DailyViewRow = {
  day: Date | string;
  totalViews: bigint | number;
  uniqueViews: bigint | number;
};

type UniqueCountRow = {
  count: bigint | number;
};

type PostUniqueViewRow = {
  postId: string;
  uniqueViews: bigint | number;
  totalEvents: bigint | number;
};

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly postService: PostService,
  ) {}

  async getDashboardStats() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const viewWindowDays = 14;
    const viewsWindowStart = new Date(todayStart);
    viewsWindowStart.setDate(viewsWindowStart.getDate() - (viewWindowDays - 1));

    const [
      totalUsers,
      totalPosts,
      totalComments,
      totalCategories,
      postsToday,
      usersToday,
      postViewsAggregate,
      viewsToday,
      uniqueViewsTotalRows,
      dailyViewsRows,
      topViewedPosts,
    ] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.post.count(),
        this.prisma.comment.count(),
        this.prisma.category.count(),
        this.prisma.post.count({ where: { createdAt: { gte: todayStart } } }),
        this.prisma.user.count({ where: { createdAt: { gte: todayStart } } }),
        this.prisma.post.aggregate({
          _sum: {
            views: true,
          },
        }),
        this.prisma.articleView.count({
          where: {
            viewedAt: {
              gte: todayStart,
            },
          },
        }),
        this.prisma.$queryRaw<UniqueCountRow[]>`
          SELECT COUNT(DISTINCT "fingerprintHash")::bigint AS "count"
          FROM "article_views"
        `,
        this.prisma.$queryRaw<DailyViewRow[]>`
          SELECT
            DATE("viewedAt") AS "day",
            COUNT(*)::bigint AS "totalViews",
            COUNT(DISTINCT "fingerprintHash")::bigint AS "uniqueViews"
          FROM "article_views"
          WHERE "viewedAt" >= ${viewsWindowStart}
          GROUP BY DATE("viewedAt")
          ORDER BY DATE("viewedAt") ASC
        `,
        this.prisma.post.findMany({
          where: {
            status: 'PUBLISHED',
          },
          orderBy: [{ views: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
          take: 8,
          select: {
            id: true,
            title: true,
            slug: true,
            views: true,
            publishedAt: true,
          },
        }),
      ]);

    const topViewedPostIds = topViewedPosts.map((post) => post.id);

    const postUniqueViewRows =
      topViewedPostIds.length > 0
        ? await this.prisma.$queryRaw<PostUniqueViewRow[]>`
            SELECT
              "postId",
              COUNT(DISTINCT "fingerprintHash")::bigint AS "uniqueViews",
              COUNT(*)::bigint AS "totalEvents"
            FROM "article_views"
            WHERE "postId" IN (${Prisma.join(topViewedPostIds)})
            GROUP BY "postId"
          `
        : [];

    const uniqueByPostId = new Map(
      postUniqueViewRows.map((row) => [
        row.postId,
        {
          uniqueViews: Number(row.uniqueViews),
          totalEvents: Number(row.totalEvents),
        },
      ]),
    );

    const topViewedPostsWithUnique = topViewedPosts.map((post) => {
      const unique = uniqueByPostId.get(post.id);

      return {
        ...post,
        uniqueViews: unique?.uniqueViews ?? 0,
        viewEvents: unique?.totalEvents ?? 0,
      };
    });

    const dailyViewsByDate = new Map(
      dailyViewsRows.map((row) => {
        const date = (row.day instanceof Date ? row.day : new Date(row.day))
          .toISOString()
          .slice(0, 10);

        return [
          date,
          {
            totalViews: Number(row.totalViews),
            uniqueViews: Number(row.uniqueViews),
          },
        ] as const;
      }),
    );

    const dailySeries = Array.from({ length: viewWindowDays }, (_, index) => {
      const date = new Date(viewsWindowStart);
      date.setDate(viewsWindowStart.getDate() + index);
      const dateKey = date.toISOString().slice(0, 10);
      const row = dailyViewsByDate.get(dateKey);

      return {
        date: dateKey,
        totalViews: row?.totalViews ?? 0,
        uniqueViews: row?.uniqueViews ?? 0,
      };
    });

    const totalViews = postViewsAggregate._sum.views ?? 0;
    const totalUniqueViews = Number(uniqueViewsTotalRows[0]?.count ?? 0);

    return {
      totals: {
        totalUsers,
        totalPosts,
        totalComments,
        totalCategories,
        totalViews,
        totalUniqueViews,
      },
      today: {
        postsToday,
        usersToday,
        viewsToday,
      },
      views: {
        windowDays: viewWindowDays,
        topViewedPost: topViewedPostsWithUnique[0] ?? null,
        topViewedPosts: topViewedPostsWithUnique,
        dailySeries,
      },
    };
  }

  async getUsers(query: UserQueryDto) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (query.search?.trim()) {
      const search = query.search.trim();
      where['OR'] = [
        { username: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (query.role) {
      where['role'] = query.role;
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          isBanned: true,
          bannedReason: true,
          createdAt: true,
          updatedAt: true,
          profile: {
            select: {
              avatarUrl: true,
              bio: true,
            },
          },
          _count: {
            select: {
              posts: true,
              comments: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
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

  async createUser(dto: AdminCreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim();

    const [existingEmail, existingUsername] = await Promise.all([
      this.prisma.user.findFirst({
        where: {
          email: {
            equals: email,
            mode: 'insensitive',
          },
        },
        select: { id: true },
      }),
      this.prisma.user.findFirst({
        where: {
          username: {
            equals: username,
            mode: 'insensitive',
          },
        },
        select: { id: true },
      }),
    ]);

    if (existingEmail) {
      throw new ConflictException('Email sudah digunakan');
    }

    if (existingUsername) {
      throw new ConflictException('Username sudah digunakan');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    return this.prisma.user.create({
      data: {
        email,
        username,
        password: passwordHash,
        role: dto.role,
        profile: {
          create: {
            fullName: username,
          },
        },
      },
      select: ADMIN_CREATE_USER_SELECT,
    });
  }

  async updateUserRole(id: string, dto: UpdateUserRoleDto, actorId: string) {
    if (id === actorId) {
      throw new ForbiddenException('You cannot change your own role');
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id },
      data: { role: dto.role },
      select: { id: true, username: true, role: true },
    });
  }

  async banUser(id: string, dto: BanUserDto, actorId: string) {
    if (id === actorId) {
      throw new ForbiddenException('You cannot ban your own account');
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role === Role.SUPERADMIN) {
      throw new ForbiddenException('Cannot ban SUPERADMIN user');
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        isBanned: true,
        bannedAt: new Date(),
        bannedReason: dto.reason || 'Banned by admin',
      },
      select: {
        id: true,
        username: true,
        isBanned: true,
        bannedReason: true,
      },
    });
  }

  async unbanUser(id: string, actorId: string) {
    if (id === actorId) {
      throw new ForbiddenException('You cannot unban your own account');
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        isBanned: false,
        bannedAt: null,
        bannedReason: null,
      },
      select: { id: true, username: true, isBanned: true },
    });
  }

  getPosts(query: AdminPostQueryDto) {
    return this.postService.findAdmin(query);
  }

  createPost(dto: AdminCreatePostDto, authorId: string) {
    return this.postService.create(dto, authorId, Role.SUPERADMIN);
  }

  updatePost(id: string, dto: AdminUpdatePostDto, actorId: string) {
    return this.postService.update(id, dto, {
      id: actorId,
      role: Role.SUPERADMIN,
    });
  }

  removePost(id: string, actorId: string) {
    return this.postService.remove(id, {
      id: actorId,
      role: Role.SUPERADMIN,
    });
  }
}
