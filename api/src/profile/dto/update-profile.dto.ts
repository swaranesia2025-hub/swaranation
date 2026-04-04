import { IsOptional, IsString, MaxLength, IsUrl, Matches, MinLength } from 'class-validator';

const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'Username minimal 3 karakter' })
  @MaxLength(30, { message: 'Username maksimal 30 karakter' })
  @Matches(USERNAME_PATTERN, {
    message: 'Username hanya boleh mengandung huruf, angka, dan underscore',
  })
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160, { message: 'Bio cannot exceed 160 characters' })
  bio?: string;

  @IsOptional()
  @IsString()
  @IsUrl({}, { message: 'avatarUrl must be a valid URL' })
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Favorite topic cannot exceed 100 characters' })
  favoriteTopic?: string;
}
