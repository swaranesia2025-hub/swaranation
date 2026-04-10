import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PostService } from './post.service';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import { POST_EDITOR_ROLES } from '../auth/role.constants';
import {
  CheckPostSlugQueryDto,
  CreatePostDto,
  ListPostQueryDto,
  TrendingPostQueryDto,
} from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Controller('posts')
export class PostController {
  constructor(private readonly postService: PostService) {}

  @Public()
  @Get()
  findPublic(@Query() query: ListPostQueryDto) {
    return this.postService.findPublic(query);
  }

  @Public()
  @Get('featured')
  findFeatured() {
    return this.postService.findFeatured();
  }

  @Public()
  @Get('trending')
  findTrending(@Query() query: TrendingPostQueryDto) {
    return this.postService.findTrending(query.limit ?? 5);
  }

  @UseGuards(RolesGuard)
  @Roles(...POST_EDITOR_ROLES)
  @Get('slug/check')
  checkSlug(@Query() query: CheckPostSlugQueryDto) {
    return this.postService.checkSlugAvailability(query.value, query.excludeId);
  }

  @UseGuards(RolesGuard)
  @Roles(...POST_EDITOR_ROLES)
  @Get('preview/:id')
  getPreview(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.postService.getPreview(id, {
      id: user.sub,
      role: user.role as Role,
    });
  }

  @Public()
  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.postService.findBySlug(slug);
  }

  @UseGuards(RolesGuard)
  @Roles(...POST_EDITOR_ROLES)
  @Post()
  create(@Body() dto: CreatePostDto, @CurrentUser() user: JwtPayload) {
    return this.postService.create(dto, user.sub, user.role as Role);
  }

  @UseGuards(RolesGuard)
  @Roles(...POST_EDITOR_ROLES)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePostDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.postService.update(id, dto, {
      id: user.sub,
      role: user.role as Role,
    });
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.postService.remove(id, {
      id: user.sub,
      role: user.role as Role,
    });
  }
}
