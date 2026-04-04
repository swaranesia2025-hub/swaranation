import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import { NewsletterService } from './newsletter.service';

@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('subscribe')
  subscribe(@Body() payload: unknown) {
    return this.newsletterService.subscribe(payload);
  }

  @Public()
  @Get('verify')
  verify(@Query() query: Record<string, unknown>) {
    return this.newsletterService.verifyEmail(query);
  }

  @Public()
  @Get('unsubscribe')
  unsubscribe(@Query() query: Record<string, unknown>) {
    return this.newsletterService.unsubscribe(query);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get('subscribers')
  listSubscribers(@Query() query: Record<string, unknown>) {
    return this.newsletterService.listSubscribers(query);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get('stats')
  getStats() {
    return this.newsletterService.getStats();
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Delete('subscribers/:id')
  removeSubscriber(@Param('id') id: string) {
    return this.newsletterService.removeSubscriber(id);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get('articles')
  listArticles() {
    return this.newsletterService.listAvailableArticles();
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Post('send')
  sendNewsletter(@Body() payload: unknown, @CurrentUser() user: JwtPayload) {
    return this.newsletterService.sendNewsletter(payload, user.sub);
  }
}
