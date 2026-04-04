import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import { AdsService } from './ads.service';

@Controller('ads')
export class AdsController {
  constructor(private readonly adsService: AdsService) {}

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Post()
  create(@Body() payload: unknown, @CurrentUser() user: JwtPayload) {
    return this.adsService.create(payload, user.sub);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get()
  findAll(@Query() query: Record<string, unknown>) {
    return this.adsService.findAll(query);
  }

  @Public()
  @Get('public')
  findPublic(@Query() query: Record<string, unknown>) {
    return this.adsService.findPublic(query);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Put(':id')
  update(@Param('id') id: string, @Body() payload: unknown) {
    return this.adsService.update(id, payload);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adsService.remove(id);
  }
}
