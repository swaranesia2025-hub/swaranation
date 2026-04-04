import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdsPlacement, Prisma } from '@prisma/client';
import * as Joi from 'joi';
import { PrismaService } from '../prisma/prisma.service';

type PlacementInput = 'post_detail' | 'tag_page';

type CreateAdPayload = {
  title: string;
  image: string;
  description?: string | null;
  redirectUrl: string;
  placement: PlacementInput;
  isActive?: boolean;
  startDate?: Date | null;
  endDate?: Date | null;
};

type UpdateAdPayload = {
  title?: string;
  image?: string;
  description?: string | null;
  redirectUrl?: string;
  placement?: PlacementInput;
  isActive?: boolean;
  startDate?: Date | null;
  endDate?: Date | null;
};

type ListAdsQueryPayload = {
  page?: number;
  limit?: number;
  search?: string;
  placement?: PlacementInput;
  isActive?: boolean;
};

type PublicAdsQueryPayload = {
  placement: PlacementInput;
};

const PLACEMENT_TO_PRISMA: Record<PlacementInput, AdsPlacement> = {
  post_detail: AdsPlacement.POST_DETAIL,
  tag_page: AdsPlacement.TAG_PAGE,
};

const PRISMA_TO_PLACEMENT: Record<AdsPlacement, PlacementInput> = {
  [AdsPlacement.POST_DETAIL]: 'post_detail',
  [AdsPlacement.TAG_PAGE]: 'tag_page',
};

const createAdSchema = Joi.object<CreateAdPayload>({
  title: Joi.string().trim().min(3).max(180).required(),
  image: Joi.string().trim().uri({ scheme: ['http', 'https'] }).required(),
  description: Joi.string().trim().max(500).allow('', null).optional(),
  redirectUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).required(),
  placement: Joi.string().valid('post_detail', 'tag_page').required(),
  isActive: Joi.boolean().optional(),
  startDate: Joi.date().iso().allow(null).optional(),
  endDate: Joi.date().iso().allow(null).optional(),
}).required();

const updateAdSchema = Joi.object<UpdateAdPayload>({
  title: Joi.string().trim().min(3).max(180).optional(),
  image: Joi.string().trim().uri({ scheme: ['http', 'https'] }).optional(),
  description: Joi.string().trim().max(500).allow('', null).optional(),
  redirectUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).optional(),
  placement: Joi.string().valid('post_detail', 'tag_page').optional(),
  isActive: Joi.boolean().optional(),
  startDate: Joi.date().iso().allow(null).optional(),
  endDate: Joi.date().iso().allow(null).optional(),
})
  .min(1)
  .required();

const listAdsQuerySchema = Joi.object<ListAdsQueryPayload>({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().allow('').optional(),
  placement: Joi.string().valid('post_detail', 'tag_page').optional(),
  isActive: Joi.boolean().optional(),
}).required();

const publicAdsQuerySchema = Joi.object<PublicAdsQueryPayload>({
  placement: Joi.string().valid('post_detail', 'tag_page').required(),
}).required();

const adminAdSelect = {
  id: true,
  title: true,
  image: true,
  description: true,
  redirectUrl: true,
  placement: true,
  isActive: true,
  startDate: true,
  endDate: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  createdBy: {
    select: {
      id: true,
      username: true,
      email: true,
    },
  },
} satisfies Prisma.AdSelect;

type AdminAdRecord = Prisma.AdGetPayload<{
  select: typeof adminAdSelect;
}>;

const publicAdSelect = {
  id: true,
  title: true,
  image: true,
  description: true,
  redirectUrl: true,
  placement: true,
  isActive: true,
  startDate: true,
  endDate: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AdSelect;

type PublicAdRecord = Prisma.AdGetPayload<{
  select: typeof publicAdSelect;
}>;

@Injectable()
export class AdsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(rawPayload: unknown, actorId: string) {
    const payload = this.validatePayload<CreateAdPayload>(createAdSchema, rawPayload);

    this.assertDateRangeValid(payload.startDate ?? null, payload.endDate ?? null);

    const created = await this.prisma.ad.create({
      data: {
        title: payload.title,
        image: payload.image,
        description: this.normalizeDescription(payload.description),
        redirectUrl: payload.redirectUrl,
        placement: PLACEMENT_TO_PRISMA[payload.placement],
        isActive: payload.isActive ?? true,
        startDate: payload.startDate ?? null,
        endDate: payload.endDate ?? null,
        createdById: actorId,
      },
      select: adminAdSelect,
    });

    return this.mapAdminAd(created);
  }

  async findAll(rawQuery: Record<string, unknown>) {
    const query = this.validatePayload<ListAdsQueryPayload>(listAdsQuerySchema, rawQuery);
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const where: Prisma.AdWhereInput = {};

    if (query.placement) {
      where.placement = PLACEMENT_TO_PRISMA[query.placement];
    }

    if (typeof query.isActive === 'boolean') {
      where.isActive = query.isActive;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { redirectUrl: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.ad.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }],
        select: adminAdSelect,
      }),
      this.prisma.ad.count({ where }),
    ]);

    return {
      data: data.map((entry) => this.mapAdminAd(entry)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findPublic(rawQuery: Record<string, unknown>) {
    const query = this.validatePayload<PublicAdsQueryPayload>(
      publicAdsQuerySchema,
      rawQuery,
    );

    const now = new Date();

    const record = await this.prisma.ad.findFirst({
      where: {
        placement: PLACEMENT_TO_PRISMA[query.placement],
        isActive: true,
        AND: [
          {
            OR: [{ startDate: null }, { startDate: { lte: now } }],
          },
          {
            OR: [{ endDate: null }, { endDate: { gte: now } }],
          },
        ],
      },
      orderBy: [{ createdAt: 'desc' }],
      select: publicAdSelect,
    });

    if (!record) {
      return null;
    }

    return this.mapPublicAd(record);
  }

  async update(id: string, rawPayload: unknown) {
    const existing = await this.prisma.ad.findUnique({
      where: { id },
      select: {
        id: true,
        startDate: true,
        endDate: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Ad not found');
    }

    const payload = this.validatePayload<UpdateAdPayload>(updateAdSchema, rawPayload);
    const nextStartDate = payload.startDate === undefined ? existing.startDate : payload.startDate;
    const nextEndDate = payload.endDate === undefined ? existing.endDate : payload.endDate;

    this.assertDateRangeValid(nextStartDate ?? null, nextEndDate ?? null);

    const data: Prisma.AdUpdateInput = {};

    if (payload.title !== undefined) {
      data.title = payload.title;
    }

    if (payload.image !== undefined) {
      data.image = payload.image;
    }

    if (payload.description !== undefined) {
      data.description = this.normalizeDescription(payload.description);
    }

    if (payload.redirectUrl !== undefined) {
      data.redirectUrl = payload.redirectUrl;
    }

    if (payload.placement !== undefined) {
      data.placement = PLACEMENT_TO_PRISMA[payload.placement];
    }

    if (payload.isActive !== undefined) {
      data.isActive = payload.isActive;
    }

    if (payload.startDate !== undefined) {
      data.startDate = payload.startDate;
    }

    if (payload.endDate !== undefined) {
      data.endDate = payload.endDate;
    }

    const updated = await this.prisma.ad.update({
      where: { id },
      data,
      select: adminAdSelect,
    });

    return this.mapAdminAd(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.ad.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Ad not found');
    }

    await this.prisma.ad.delete({ where: { id } });

    return { message: 'Ad deleted successfully' };
  }

  private mapAdminAd(ad: AdminAdRecord) {
    return {
      ...ad,
      placement: PRISMA_TO_PLACEMENT[ad.placement],
    };
  }

  private mapPublicAd(ad: PublicAdRecord) {
    return {
      ...ad,
      placement: PRISMA_TO_PLACEMENT[ad.placement],
    };
  }

  private normalizeDescription(value: string | null | undefined) {
    if (value === null || value === undefined) {
      return null;
    }

    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private assertDateRangeValid(startDate: Date | null, endDate: Date | null) {
    if (startDate && endDate && endDate.getTime() < startDate.getTime()) {
      throw new BadRequestException('endDate must be greater than or equal to startDate');
    }
  }

  private validatePayload<T>(schema: Joi.ObjectSchema, payload: unknown): T {
    const { value, error } = schema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      throw new BadRequestException(error.details.map((entry) => entry.message));
    }

    return value as T;
  }
}
