import {
  Body,
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { AdminService } from './admin.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';
import {
  AdminCreateUserDto,
  AdminCreatePostDto,
  AdminPostQueryDto,
  AdminUpdatePostDto,
  BanUserDto,
  UpdateUserRoleDto,
  UserQueryDto,
} from './dto';

@Controller('admin')
@UseGuards(RolesGuard)
@Roles(Role.SUPERADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('users')
  getUsers(@Query() query: UserQueryDto) {
    return this.adminService.getUsers(query);
  }

  @Post('users')
  createUser(@Body() dto: AdminCreateUserDto) {
    return this.adminService.createUser(dto);
  }

  @Patch('users/:id/role')
  updateUserRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.adminService.updateUserRole(id, dto, actor.sub);
  }

  @Patch('users/:id/ban')
  banUser(
    @Param('id') id: string,
    @Body() dto: BanUserDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.adminService.banUser(id, dto, actor.sub);
  }

  @Patch('users/:id/unban')
  unbanUser(@Param('id') id: string, @CurrentUser() actor: JwtPayload) {
    return this.adminService.unbanUser(id, actor.sub);
  }

  @Get('posts')
  getPosts(@Query() query: AdminPostQueryDto) {
    return this.adminService.getPosts(query);
  }

  @Post('posts')
  createPost(
    @Body() dto: AdminCreatePostDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.adminService.createPost(dto, user.sub);
  }

  @Patch('posts/:id')
  updatePost(
    @Param('id') id: string,
    @Body() dto: AdminUpdatePostDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.adminService.updatePost(id, dto, user.sub);
  }

  @Delete('posts/:id')
  removePost(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.adminService.removePost(id, user.sub);
  }
}
