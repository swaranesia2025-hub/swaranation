import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PrismaModule } from '../prisma/prisma.module';
import { PostModule } from '../post/post.module';

@Module({
  imports: [PrismaModule, PostModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
