import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PostService } from '../post/post.service';
import {
  AdminCreatePostDto,
  AdminPostQueryDto,
  AdminUpdatePostDto,
  BanUserDto,
  UpdateUserRoleDto,
  UserQueryDto,
} from './dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly postService: PostService,
  ) {}

  async getDashboardStats() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [totalUsers, totalPosts, totalComments, totalCategories, postsToday, usersToday] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.post.count(),
        this.prisma.comment.count(),
        this.prisma.category.count(),
        this.prisma.post.count({ where: { createdAt: { gte: todayStart } } }),
        this.prisma.user.count({ where: { createdAt: { gte: todayStart } } }),
      ]);

    return {
      totals: {
        totalUsers,
        totalPosts,
        totalComments,
        totalCategories,
      },
      today: {
        postsToday,
        usersToday,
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
