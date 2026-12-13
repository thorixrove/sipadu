import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { NotificationSchedulerService } from './notification-scheduler.service';
import { NotificationsService } from './notifications.service';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';

// Semua endpoint di sini khusus admin.
@Roles(Role.ADMIN)
@Controller('notifications')
export class NotificationsController {
    constructor(
        private readonly notifications: NotificationsService,
        private readonly scheduler: NotificationSchedulerService,
    ) { }

    @Get()
    list(@Query() query: QueryNotificationsDto) {
        return this.notifications.list(query);
    }

    @Get('status')
    status() {
        return this.notifications.status();
    }

    // Memproses sekarang tanpa menunggu putaran 5 menit (berguna untuk uji di mode log).
    @Post('run')
    @HttpCode(200)
    run() {
        return this.scheduler.run();
    }

    @Post(':id/retry')
    @HttpCode(200)
    retry(@Param('id', ParseIdPipe) id: string) {
        return this.notifications.retry(id);
    }
}