import { Module } from '@nestjs/common';
import { PostModule } from '../post/post.module';
import { PrismaModule } from '../prisma/prisma.module';
import { TagController } from './tag.controller';
import { TagService } from './tag.service';

@Module({
  imports: [PostModule, PrismaModule],
  controllers: [TagController],
  providers: [TagService],
})
export class TagModule {}
