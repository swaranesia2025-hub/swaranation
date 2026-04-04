import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { sanitizePlainText } from '../common/sanitization/content-sanitizer.util';
import {
  AuthorSocialLinksDto,
  UpdateAuthorProfileDto,
} from './dto/update-author-profile.dto';

type SocialLinksResponse = {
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

const SOCIAL_LINK_HOST_ALLOWLIST: Partial<
  Record<keyof SocialLinksResponse, string[]>
> = {
  twitter: ['x.com', 'twitter.com'],
  instagram: ['instagram.com'],
  linkedin: ['linkedin.com'],
  github: ['github.com'],
};

const USER_PROFILE_SELECT = {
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
} as const;

const PUBLIC_AUTHOR_SELECT = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
  profile: {
    select: {
      fullName: true,
      bio: true,
      avatarUrl: true,
      socialLinks: true,
    },
  },
} as const;

function normalizeSocialLinks(value: unknown): SocialLinksResponse | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const rawRecord = value as Record<string, unknown>;
  const normalized: SocialLinksResponse = {};

  for (const key of SOCIAL_LINK_KEYS) {
    const raw = rawRecord[key];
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

function mapUserProfileResponse(user: Prisma.UserGetPayload<{ select: typeof USER_PROFILE_SELECT }>) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    fullName: user.profile?.fullName?.trim() || user.username,
    bio: user.profile?.bio ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    socialLinks: normalizeSocialLinks(user.profile?.socialLinks),
    favoriteTopic: user.profile?.favoriteTopic ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function mapPublicAuthorResponse(
  user: Prisma.UserGetPayload<{ select: typeof PUBLIC_AUTHOR_SELECT }>,
) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    fullName: user.profile?.fullName?.trim() || user.username,
    bio: user.profile?.bio ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    socialLinks: normalizeSocialLinks(user.profile?.socialLinks),
    createdAt: user.createdAt,
  };
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return users;
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User dengan id ${id} tidak ditemukan`);
    }

    return user;
  }

  async findByUsername(username: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User '${username}' tidak ditemukan`);
    }

    return user;
  }

  async getPublicAuthorById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: PUBLIC_AUTHOR_SELECT,
    });

    if (!user || user.role === Role.USER) {
      throw new NotFoundException('Author tidak ditemukan');
    }

    return mapPublicAuthorResponse(user);
  }

  async updateOwnAuthorProfile(userId: string, dto: UpdateAuthorProfileDto) {
    const actor = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
      },
    });

    if (!actor) {
      throw new NotFoundException('User tidak ditemukan');
    }

    if (actor.role !== Role.AUTHOR) {
      throw new ForbiddenException('Hanya AUTHOR yang dapat memperbarui endpoint ini');
    }

    const nextFullName =
      dto.fullName === undefined ? undefined : sanitizePlainText(dto.fullName, 120);
    const nextBio = dto.bio === undefined ? undefined : sanitizePlainText(dto.bio, 160);
    const nextAvatarUrl = dto.avatarUrl?.trim();
    const nextSocialLinks =
      dto.socialLinks === undefined
        ? undefined
        : this.normalizeIncomingSocialLinks(dto.socialLinks);

    if (nextFullName !== undefined && nextFullName.length < 3) {
      throw new BadRequestException('Nama lengkap minimal 3 karakter');
    }

    const profileCreate: Prisma.ProfileCreateWithoutUserInput = {};
    const profileUpdate: Prisma.ProfileUpdateWithoutUserInput = {};

    if (nextFullName !== undefined) {
      profileCreate.fullName = nextFullName;
      profileUpdate.fullName = nextFullName;
    }

    if (nextBio !== undefined) {
      profileCreate.bio = nextBio;
      profileUpdate.bio = nextBio;
    }

    if (nextAvatarUrl !== undefined) {
      profileCreate.avatarUrl = nextAvatarUrl;
      profileUpdate.avatarUrl = nextAvatarUrl;
    }

    if (nextSocialLinks !== undefined) {
      const socialLinksPayload = nextSocialLinks ?? {};
      profileCreate.socialLinks = socialLinksPayload;
      profileUpdate.socialLinks = socialLinksPayload;
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          upsert: {
            create: profileCreate,
            update: profileUpdate,
          },
        },
      },
      select: USER_PROFILE_SELECT,
    });

    return mapUserProfileResponse(updated);
  }

  private normalizeIncomingSocialLinks(
    input: AuthorSocialLinksDto,
  ): SocialLinksResponse | null {
    const normalized: SocialLinksResponse = {};

    for (const key of SOCIAL_LINK_KEYS) {
      const raw = input[key];
      if (typeof raw !== 'string') {
        continue;
      }

      const cleaned = raw.trim();
      if (!cleaned) {
        continue;
      }

      this.assertAllowedSocialDomain(key, cleaned);
      normalized[key] = cleaned;
    }

    return Object.keys(normalized).length > 0 ? normalized : null;
  }

  private assertAllowedSocialDomain(
    key: keyof SocialLinksResponse,
    value: string,
  ) {
    if (key === 'website') {
      return;
    }

    const allowlist = SOCIAL_LINK_HOST_ALLOWLIST[key] ?? [];
    if (allowlist.length === 0) {
      return;
    }

    let hostname: string;
    try {
      const parsed = new URL(value);
      hostname = parsed.hostname.toLowerCase();
    } catch {
      throw new BadRequestException(`URL ${key} tidak valid`);
    }

    const isAllowed = allowlist.some((candidate) =>
      this.matchesAllowedHost(hostname, candidate),
    );

    if (!isAllowed) {
      throw new BadRequestException(`URL ${key} harus berasal dari domain ${allowlist.join(', ')}`);
    }
  }

  private matchesAllowedHost(hostname: string, candidateHost: string) {
    const normalizedHost = hostname.replace(/^www\./, '');
    const normalizedCandidate = candidateHost.toLowerCase().replace(/^www\./, '');

    return (
      normalizedHost === normalizedCandidate ||
      normalizedHost.endsWith(`.${normalizedCandidate}`)
    );
  }
}
