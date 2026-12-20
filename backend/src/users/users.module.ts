import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersImportService } from './users-import.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UsersExportService } from './users-export.service';

@Module({
  imports: [NotificationsModule],
  controllers: [UsersController],
  providers: [UsersService, UsersImportService, UsersExportService],
})
export class UsersModule { }