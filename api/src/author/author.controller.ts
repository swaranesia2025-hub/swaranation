import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthorService } from './author.service';
import { AuthorListQueryDto, AuthorPostsQueryDto } from './dto/author-query.dto';

@Controller('authors')
@UseGuards(RolesGuard)
@Roles(Role.SUPERADMIN)
export class AuthorController {
  constructor(private readonly authorService: AuthorService) {}

  @Get()
  getAuthors(@Query() query: AuthorListQueryDto) {
    return this.authorService.getAuthors(query);
  }

  @Get(':id/posts')
  getAuthorPosts(@Param('id') id: string, @Query() query: AuthorPostsQueryDto) {
    return this.authorService.getAuthorPosts(id, query);
  }
}
