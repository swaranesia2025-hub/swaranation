import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { PostService } from './post.service';
import { ListPostQueryDto } from './dto/create-post.dto';

@Controller('articles')
export class ArticlePublicController {
  constructor(private readonly postService: PostService) {}

  @Public()
  @Get()
  findPublic(@Query() query: ListPostQueryDto) {
    return this.postService.findPublicArticles(query);
  }
}
