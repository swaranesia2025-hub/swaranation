import { Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { INTERACTION_ROLES } from '../auth/role.constants';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { InteractionService } from './interaction.service';

@Controller()
export class InteractionController {
  constructor(private readonly interactionService: InteractionService) {}

  @Post('posts/:postId/likes')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  likePost(@Param('postId') postId: string, @CurrentUser() user: JwtPayload) {
    return this.interactionService.likePost(postId, user.sub);
  }

  @Delete('posts/:postId/likes')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  unlikePost(@Param('postId') postId: string, @CurrentUser() user: JwtPayload) {
    return this.interactionService.unlikePost(postId, user.sub);
  }

  @Post('posts/:postId/bookmarks')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  bookmarkPost(@Param('postId') postId: string, @CurrentUser() user: JwtPayload) {
    return this.interactionService.bookmarkPost(postId, user.sub);
  }

  @Delete('posts/:postId/bookmarks')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  unbookmarkPost(@Param('postId') postId: string, @CurrentUser() user: JwtPayload) {
    return this.interactionService.unbookmarkPost(postId, user.sub);
  }

  @Get('posts/:postId/interactions')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  getPostInteraction(@Param('postId') postId: string, @CurrentUser() user: JwtPayload) {
    return this.interactionService.getInteractionSummary(postId, user.sub);
  }

  @Get('me/bookmarks')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  getMyBookmarks(@CurrentUser() user: JwtPayload, @Query() query: PaginationQueryDto) {
    return this.interactionService.getMyBookmarks(
      user.sub,
      Number(query.page ?? 1),
      Number(query.limit ?? 10),
    );
  }
}
