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
import { sanitizePlainText } from '../common/sanitization/content-sanitizer.util';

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
      fullName: true,
      bio: true,
      avatarUrl: true,
      socialLinks: true,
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
      fullName: true,
      bio: true,
      avatarUrl: true,
      socialLinks: true,
      favoriteTopic: true,
    },
  },
};

type ProfileSocialLinks = {
  twitter?: string;
  instagram?: string;
  linkedin?: string;
  github?: string;
  website?: string;
};

const SOCIAL_LINK_KEYS = [
  'twitter',
  'instagram',
  'linkedin',
  'github',
  'website',
] as const;

function normalizeSocialLinks(value: unknown): ProfileSocialLinks | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const normalized: ProfileSocialLinks = {};

  for (const key of SOCIAL_LINK_KEYS) {
    const raw = record[key];
    if (typeof raw !== 'string') {
      continue;
    }

    const cleaned = raw.trim();
    if (!cleaned) {
      continue;
    }

    normalized[key] = cleaned;
  }

  return Object.keys(normalized).length > 0 ? normalized : null;
}

// Helper for mapping nested Prisma result to flat DTO
function mapToProfileResponse(user: any): ProfileResponseDto {
  const fullName = user.profile?.fullName?.trim() || user.username;

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    fullName,
    role: user.role,
    bio: user.profile?.bio ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    socialLinks: normalizeSocialLinks(user.profile?.socialLinks),
    favoriteTopic: user.profile?.favoriteTopic ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function mapToPublicProfileResponse(user: any): PublicProfileResponseDto {
  const fullName = user.profile?.fullName?.trim() || user.username;

  return {
    username: user.username,
    fullName,
    role: user.role,
    bio: user.profile?.bio ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    socialLinks: normalizeSocialLinks(user.profile?.socialLinks),
    favoriteTopic: user.profile?.favoriteTopic ?? null,
    createdAt: user.createdAt,
  };
}

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyPosts(userId: string, page = 1, limit = 6, search?: string) {
    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safeLimit = Number.isFinite(limit)
      ? Math.min(20, Math.max(1, Math.floor(limit)))
      : 6;
    const skip = (safePage - 1) * safeLimit;

    const normalizedSearch =
      typeof search === 'string' ? search.trim().slice(0, 120) : '';
    const where = {
      authorId: userId,
      ...(normalizedSearch
        ? {
            title: {
              contains: normalizedSearch,
              mode: 'insensitive' as const,
            },
          }
        : {}),
    };

    const [posts, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: safeLimit,
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          views: true,
          thumbnailUrl: true,
          createdAt: true,
          publishedAt: true,
          postTags: {
            select: {
              tag: {
                select: {
                  name: true,
                },
              },
            },
          },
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
        where,
      }),
    ]);

    const data = posts.map(({ postCategories, postTags, views, ...post }) => {
      const categories = postCategories.map((entry) => entry.category);
      const category = categories[0] ?? null;
      const tags = postTags.map((entry) => entry.tag.name).sort((a, b) => a.localeCompare(b));

      return {
        ...post,
        tags,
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
    const nextFullName = dto.fullName ? sanitizePlainText(dto.fullName, 120) : undefined;
    const nextUsername = dto.username?.trim();
    const nextBio =
      dto.bio === undefined ? undefined : sanitizePlainText(dto.bio, 160);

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
              fullName: nextFullName,
              bio: nextBio,
              avatarUrl: dto.avatarUrl,
              favoriteTopic: dto.favoriteTopic,
            },
            update: {
              fullName: nextFullName,
              bio: nextBio,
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
