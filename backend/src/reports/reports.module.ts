import { Module } from '@nestjs/common';
import { ClockService } from '../common/clock/clock.service';
import { DashboardService } from './dashboard.service';
import { RecapExportService } from './recap-export.service';
import { RecapService } from './recap.service';
import { ReportsController } from './reports.controller';

@Module({
    controllers: [ReportsController],
    providers: [ClockService, DashboardService, RecapService, RecapExportService],
})
export class ReportsModule { }