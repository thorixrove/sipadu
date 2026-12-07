import { Module } from '@nestjs/common';
import { ScheduleGeneratorService } from './schedule-generator.service';
import { SchedulesController } from './schedules.controller';
import { SchedulesService } from './schedules.service';

@Module({
  controllers: [SchedulesController],
  providers: [SchedulesService, ScheduleGeneratorService],
})
export class SchedulesModule {}