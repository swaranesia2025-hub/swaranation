import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileResponseDto, PublicProfileResponseDto } from './dto/profile-response.dto';

const BCRYPT_ROUNDS = 10;

// Prisma select — never return password / refreshToken
const PROFILE_SELECT = {
  id: true,
  email: true,
  username: true,
  role: true,
  createdAt: true,
  updatedAt: true,
  profile: {
    select: {
      bio: true,
      avatarUrl: true,
      favoriteTopic: true,
    },
  },
};

const PUBLIC_PROFILE_SELECT = {
  username: true,
  role: true,
  createdAt: true,
  profile: {
    select: {
      bio: true,
      avatarUrl: true,
      favoriteTopic: true,
    },
  },
};

// Helper for mapping nested Prisma result to flat DTO
function mapToProfileResponse(user: any): ProfileResponseDto {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    bio: user.profile?.bio ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    favoriteTopic: user.profile?.favoriteTopic ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function mapToPublicProfileResponse(user: any): PublicProfileResponseDto {
  return {
    username: user.username,
    role: user.role,
    bio: user.profile?.bio ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    favoriteTopic: user.profile?.favoriteTopic ?? null,
    createdAt: user.createdAt,
  };
}

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyPosts(userId: string, page = 1, limit = 6) {
    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safeLimit = Number.isFinite(limit)
      ? Math.min(20, Math.max(1, Math.floor(limit)))
      : 6;
    const skip = (safePage - 1) * safeLimit;

    const [posts, total] = await Promise.all([
      this.prisma.post.findMany({
        where: {
          authorId: userId,
        },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: safeLimit,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          thumbnailUrl: true,
          tags: true,
          createdAt: true,
          publishedAt: true,
          _count: {
            select: {
              comments: true,
            },
          },
          postCategories: {
            select: {
              category: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.post.count({
        where: {
          authorId: userId,
        },
      }),
    ]);

    const data = posts.map(({ postCategories, ...post }) => {
      const categories = postCategories.map((entry) => entry.category);
      const category = categories[0] ?? null;

      return {
        ...post,
        categories,
        category,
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

  /**
   * GET /profile/me — Return logged-in user's own profile
   */
  async getMyProfile(userId: string): Promise<ProfileResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: PROFILE_SELECT,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return mapToProfileResponse(user);
  }

  /**
   * PATCH /profile/me/password — Change own password securely.
   */
  async changeMyPassword(userId: string, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmNewPassword) {
      throw new BadRequestException('Konfirmasi password baru tidak cocok');
    }

    if (dto.oldPassword === dto.newPassword) {
      throw new BadRequestException('Password baru tidak boleh sama dengan password lama');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        password: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldPasswordValid = await bcrypt.compare(dto.oldPassword, user.password);

    if (!oldPasswordValid) {
      throw new UnauthorizedException('Password lama tidak sesuai');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        password: passwordHash,
      },
    });

    return { message: 'Password berhasil diperbarui' };
  }

  /**
   * PATCH /profile/me — Update logged-in user's own profile
   */
  async updateMyProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    const nextUsername = dto.username?.trim();

    const exists = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        profile: { select: { id: true } },
      },
    });

    if (!exists) {
      throw new NotFoundException('User not found');
    }

    if (nextUsername && nextUsername !== exists.username) {
      const usernameTaken = await this.prisma.user.findUnique({
        where: { username: nextUsername },
        select: { id: true },
      });

      if (usernameTaken) {
        throw new ConflictException('Username sudah digunakan');
      }
    }

    // Gunakan nested update/create (upsert logic jika profile belum ada)
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        username: nextUsername,
        profile: {
          upsert: {
            create: {
              bio: dto.bio,
              avatarUrl: dto.avatarUrl,
              favoriteTopic: dto.favoriteTopic,
            },
            update: {
              bio: dto.bio,
              avatarUrl: dto.avatarUrl,
              favoriteTopic: dto.favoriteTopic,
            },
          },
        },
      },
      select: PROFILE_SELECT,
    });

    return mapToProfileResponse(updated);
  }

  /**
   * GET /profile/:username — Return any user's public profile
   */
  async getPublicProfile(username: string): Promise<PublicProfileResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: PUBLIC_PROFILE_SELECT,
    });

    if (!user) {
      throw new NotFoundException(`User @${username} not found`);
    }

    return mapToPublicProfileResponse(user);
  }
}
