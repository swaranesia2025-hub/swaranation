import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsBoolean,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { POST_STATUSES } from './post-status.constant';

export const POST_SORTS = ['latest', 'trending', 'oldest'] as const;
export type PostSortValue = (typeof POST_SORTS)[number];

export class CreatePostDto {
  @IsString()
  @MinLength(3)
  @MaxLength(180)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(220)
  slug?: string;

  @IsString()
  @MinLength(20)
  content!: string;

  @IsUrl({}, { message: 'thumbnailUrl must be a valid URL' })
  thumbnailUrl!: string;

  @IsUUID()
  categoryId!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsIn(POST_STATUSES)
  status?: (typeof POST_STATUSES)[number];
}

export class TrendingPostQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number = 5;
}

export class CheckPostSlugQueryDto {
  @IsString()
  @MinLength(1)
  @MaxLength(220)
  value!: string;

  @IsOptional()
  @IsUUID()
  excludeId?: string;
}

export class ListPostQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  limit?: number = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  tag?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}(,\d{4}-\d{2}-\d{2})?$/, {
    message: 'date must use YYYY-MM-DD or YYYY-MM-DD,YYYY-MM-DD format',
  })
  date?: string;

  @IsOptional()
  @IsIn(POST_SORTS)
  sort?: PostSortValue = 'latest';

  @IsOptional()
  @IsIn(POST_STATUSES)
  status?: (typeof POST_STATUSES)[number];
}
