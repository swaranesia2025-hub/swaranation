import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PostController } from './post.controller';
import { ArticlePublicController } from './article-public.controller';
import { PostService } from './post.service';

@Module({
  imports: [PrismaModule],
  controllers: [PostController, ArticlePublicController],
  providers: [PostService],
  exports: [PostService],
})
export class PostModule {}
