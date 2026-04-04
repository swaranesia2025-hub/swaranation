import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { UserService } from './user.service';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import { UpdateAuthorProfileDto } from './dto/update-author-profile.dto';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get()
  async findAll() {
    const users = await this.userService.findAll();
    return { users };
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get('admin/:id')
  async findOneAdmin(@Param('id') id: string) {
    const user = await this.userService.findOne(id);
    return { user };
  }

  @UseGuards(RolesGuard)
  @Roles(Role.SUPERADMIN)
  @Get('username/:username')
  async findByUsername(@Param('username') username: string) {
    const user = await this.userService.findByUsername(username);
    return { user };
  }

  @UseGuards(RolesGuard)
  @Roles(Role.AUTHOR)
  @Put('profile')
  async updateMyAuthorProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateAuthorProfileDto,
  ) {
    return this.userService.updateOwnAuthorProfile(user.sub, dto);
  }

  @Public()
  @Get(':id')
  async findPublicAuthorById(@Param('id') id: string) {
    return this.userService.getPublicAuthorById(id);
  }
}
