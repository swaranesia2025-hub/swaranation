import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Public } from '../auth/decorators/public.decorator';
import { ListPostQueryDto } from '../post/dto/create-post.dto';
import { PopularTagsQueryDto, TagAnalyticsQueryDto } from './dto/tag-query.dto';
import { TagSlugParamDto } from './dto/tag-slug-param.dto';
import { TagService } from './tag.service';

@Controller('tags')
export class TagController {
  constructor(private readonly tagService: TagService) {}

  @Public()
  @Get('popular')
  findPopular(@Query() query: PopularTagsQueryDto) {
    return this.tagService.findPopular(query.limit ?? 10);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get('analytics')
  getAnalytics(@Query() query: TagAnalyticsQueryDto) {
    return this.tagService.getAnalytics(query);
  }

  @Public()
  @Get(':slug')
  findBySlug(@Param() params: TagSlugParamDto) {
    return this.tagService.findBySlug(params.slug);
  }

  @Public()
  @Get(':slug/posts')
  findPostsBySlug(@Param() params: TagSlugParamDto, @Query() query: ListPostQueryDto) {
    return this.tagService.findPostsBySlug(params.slug, query);
  }
}
