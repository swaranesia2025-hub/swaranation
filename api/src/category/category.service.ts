import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { sanitizePlainText } from '../common/sanitization/content-sanitizer.util';
import { slugify } from '../common/utils/slug.util';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const categories = await this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { postCategories: true } } },
    });

    return categories.map(({ _count, ...category }) => ({
      ...category,
      postCount: _count.postCategories,
      _count: {
        posts: _count.postCategories,
      },
    }));
  }

  async create(dto: CreateCategoryDto) {
    const normalizedName = sanitizePlainText(dto.name, 80);
    const normalizedDescription = dto.description
      ? sanitizePlainText(dto.description, 240)
      : null;
    const normalizedSlug = slugify(dto.slug ?? normalizedName);

    if (!normalizedSlug) {
      throw new BadRequestException('Category slug cannot be empty');
    }

    const exists = await this.prisma.category.findUnique({
      where: { slug: normalizedSlug },
      select: { id: true },
    });

    if (exists) {
      throw new ConflictException('Category slug already exists');
    }

    return this.prisma.category.create({
      data: {
        name: normalizedName,
        slug: normalizedSlug,
        description: normalizedDescription,
      },
    });
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      select: { id: true, name: true, slug: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const nextName = dto.name ? sanitizePlainText(dto.name, 80) : category.name;
    const nextSlug = dto.slug
      ? slugify(dto.slug)
      : dto.name
        ? slugify(nextName)
        : category.slug;

    if (!nextSlug) {
      throw new BadRequestException('Category slug cannot be empty');
    }

    if (nextSlug !== category.slug) {
      const slugUsed = await this.prisma.category.findUnique({
        where: { slug: nextSlug },
        select: { id: true },
      });
      if (slugUsed) {
        throw new ConflictException('Category slug already exists');
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        name: nextName,
        slug: nextSlug,
        description: dto.description ? sanitizePlainText(dto.description, 240) : dto.description,
      },
    });
  }

  async remove(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { postCategories: true } } },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category._count.postCategories > 0) {
      throw new BadRequestException(
        `Cannot delete category with ${category._count.postCategories} post(s).`,
      );
    }

    await this.prisma.category.delete({ where: { id } });
    return { message: 'Category deleted successfully' };
  }
}
