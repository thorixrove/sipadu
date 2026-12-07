import { Module } from '@nestjs/common';
import { UsersImportService } from './users-import.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService, UsersImportService],
})
export class UsersModule {}