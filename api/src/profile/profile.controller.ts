import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { UploadService } from '../upload/upload.service';
import type { JwtPayload } from '../auth/strategies/access-token.strategy';

@Controller('profile')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly uploadService: UploadService,
  ) {}

  /**
   * GET /api/profile/me
   * Returns the authenticated user's own profile.
   */
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getMyProfile(@CurrentUser() user: JwtPayload) {
    return this.profileService.getMyProfile(user.sub);
  }

  /**
   * GET /api/profile/me/posts
   * Returns authenticated user's own posts for profile page.
   */
  @Get('me/posts')
  @HttpCode(HttpStatus.OK)
  async getMyPosts(
    @CurrentUser() user: JwtPayload,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const parsedPage = page ? parseInt(page, 10) : 1;
    const parsedLimit = limit ? parseInt(limit, 10) : 6;
    return this.profileService.getMyPosts(user.sub, parsedPage, parsedLimit, search);
  }

  /**
   * Deprecated alias for older clients.
   */
  @Get('me/threads')
  @HttpCode(HttpStatus.OK)
  async getMyThreadsAlias(
    @CurrentUser() user: JwtPayload,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const parsedPage = page ? parseInt(page, 10) : 1;
    const parsedLimit = limit ? parseInt(limit, 10) : 6;
    return this.profileService.getMyPosts(user.sub, parsedPage, parsedLimit, search);
  }

  /**
   * PATCH /api/profile/me
    * Updates fullName, username, bio, avatarUrl, or profile preference fields.
   */
  @Patch('me')
  @HttpCode(HttpStatus.OK)
  async updateMyProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profileService.updateMyProfile(user.sub, dto);
  }

  /**
   * PATCH /api/profile/me/password
   * Update authenticated user's password with old password verification.
   */
  @Patch('me/password')
  @HttpCode(HttpStatus.OK)
  async changeMyPassword(
    @CurrentUser() user: JwtPayload,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.profileService.changeMyPassword(user.sub, dto);
  }

  /**
   * POST /api/profile/me/avatar
   * Upload a new profile photo via multipart/form-data.
   * Field name: "file"
   */
  @Post('me/avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadAvatar(
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    const avatarUrl = await this.uploadService.uploadImage(file, 'urgenz-blog/avatars');
    return this.profileService.updateMyProfile(user.sub, { avatarUrl });
  }

  /**
   * GET /api/profile/:username
   * Returns a public-safe view of any user's profile.
   */
  @Get(':username')
  @Public()
  @HttpCode(HttpStatus.OK)
  async getPublicProfile(@Param('username') username: string) {
    return this.profileService.getPublicProfile(username);
  }
}
