import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
  ValidateNested,
  Matches,
} from 'class-validator';

const URL_OPTIONS = {
  require_protocol: true,
  protocols: ['http', 'https'],
};

const NON_EMPTY_PATTERN = /\S/;

export class AuthorSocialLinksDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl(URL_OPTIONS, { message: 'URL Twitter/X tidak valid' })
  twitter?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl(URL_OPTIONS, { message: 'URL Instagram tidak valid' })
  instagram?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl(URL_OPTIONS, { message: 'URL LinkedIn tidak valid' })
  linkedin?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl(URL_OPTIONS, { message: 'URL GitHub tidak valid' })
  github?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl(URL_OPTIONS, { message: 'URL website tidak valid' })
  website?: string;
}

export class UpdateAuthorProfileDto {
  @IsOptional()
  @IsString()
  @Matches(NON_EMPTY_PATTERN, { message: 'Nama lengkap tidak boleh kosong' })
  @MinLength(3, { message: 'Nama lengkap minimal 3 karakter' })
  @MaxLength(120, { message: 'Nama lengkap maksimal 120 karakter' })
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160, { message: 'Bio maksimal 160 karakter' })
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @IsUrl(URL_OPTIONS, { message: 'avatarUrl harus berupa URL valid' })
  avatarUrl?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => AuthorSocialLinksDto)
  socialLinks?: AuthorSocialLinksDto;
}
