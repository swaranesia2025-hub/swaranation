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
import { EventService } from './event.service';
import {
  AddEventArticleDto,
  AddEventImagesDto,
  CreateEventDto,
  ListEventQueryDto,
  UpdateEventDto,
} from './dto/event.dto';

@Controller('events')
export class EventController {
  constructor(private readonly eventService: EventService) {}

  @Public()
  @Get()
  findAll(@Query() query: ListEventQueryDto, @CurrentUser() user: JwtPayload | null) {
    return this.eventService.findAll(query, user?.role);
  }

  @Public()
  @Get(':slug')
  findBySlug(@Param('slug') slug: string, @CurrentUser() user: JwtPayload | null) {
    return this.eventService.findBySlug(slug, user?.role);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Post()
  create(@Body() dto: CreateEventDto) {
    return this.eventService.create(dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.eventService.update(id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.eventService.remove(id);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Post(':id/images')
  addImages(@Param('id') id: string, @Body() dto: AddEventImagesDto) {
    return this.eventService.addImages(id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Delete('images/:imageId')
  removeImage(@Param('imageId') imageId: string) {
    return this.eventService.removeImage(imageId);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Post(':id/articles')
  addArticle(@Param('id') id: string, @Body() dto: AddEventArticleDto) {
    return this.eventService.addArticle(id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Delete('articles/:id')
  removeArticle(@Param('id') id: string) {
    return this.eventService.removeArticle(id);
  }
}
