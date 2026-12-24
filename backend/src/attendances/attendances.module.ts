import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ClockService } from '../common/clock/clock.service';
import { StorageModule } from '../storage/storage.module';
import { AttendanceSweeperService } from './attendance-sweeper.service';
import { AttendancesController } from './attendances.controller';
import { AttendancesService } from './attendances.service';
import { LazySweepInterceptor } from './lazy-sweep.interceptor';
import { MyScheduleController } from './my-schedule.controller';
import { MyScheduleService } from './my-schedule.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { AttendancePlottingService } from './attendance-plotting.service';
import { SettingsModule } from '../settings/settings.module';
import { ScheduleSwapService } from './schedule-swap.service';

@Module({
    imports: [ScheduleModule.forRoot(), StorageModule, NotificationsModule, SettingsModule],
    controllers: [MyScheduleController, AttendancesController],
    providers: [
        ClockService,
        MyScheduleService,
        AttendancesService,
        AttendancePlottingService,
        ScheduleSwapService,
        AttendanceSweeperService,
        { provide: APP_INTERCEPTOR, useClass: LazySweepInterceptor },
    ],
})
export class AttendancesModule { }