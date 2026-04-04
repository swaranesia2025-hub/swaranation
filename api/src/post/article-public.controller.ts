import { Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import { Public } from '../auth/decorators/public.decorator';
import { getClientIp } from '../logging/request-context.util';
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

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post(':id/view')
  trackArticleView(
    @Param('id') id: string,
    @Req() request: Request,
    @CurrentUser() user: JwtPayload | null,
  ) {
    const userAgentHeader = request.headers['user-agent'];
    const userAgent = Array.isArray(userAgentHeader)
      ? userAgentHeader[0]
      : userAgentHeader ?? null;

    return this.postService.trackArticleView(id, {
      userId: user?.sub ?? null,
      ipAddress: getClientIp(request),
      userAgent,
    });
  }
}
