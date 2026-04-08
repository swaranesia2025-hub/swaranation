import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CommentService } from './comment.service';
import {
  CreateCommentDto,
  ListCommentQueryDto,
  ListReplyQueryDto,
  UpdateCommentDto,
} from './dto/create-comment.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { INTERACTION_ROLES } from '../auth/role.constants';

@Controller()
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Public()
  @Get('posts/:postId/comments')
  findByPost(
    @Param('postId') postId: string,
    @Query() query: ListCommentQueryDto,
  ) {
    return this.commentService.findByPost(postId, query);
  }

  @Public()
  @Get('comments/:commentId/replies')
  findReplies(
    @Param('commentId') commentId: string,
    @Query() query: ListReplyQueryDto,
  ) {
    return this.commentService.findReplies(commentId, query);
  }

  @Post('posts/:postId/comments')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  create(
    @Param('postId') postId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.commentService.create(postId, dto, user.sub);
  }

  @Patch('comments/:id')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCommentDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.commentService.update(id, dto, user.sub, user.role);
  }

  @Delete('comments/:id')
  @UseGuards(RolesGuard)
  @Roles(...INTERACTION_ROLES)
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.commentService.remove(id, user.sub, user.role);
  }
}
