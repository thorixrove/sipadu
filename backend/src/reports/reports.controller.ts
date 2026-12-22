import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { ExportQueryDto } from './dto/export-query.dto';
import { PetugasCalendarQueryDto } from './dto/petugas-calendar-query.dto';
import { RecapQueryDto } from './dto/recap-query.dto';
import { RecapExportService } from './recap-export.service';
import { RecapService } from './recap.service';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Semua endpoint di sini khusus admin.
@Roles(Role.ADMIN)
@Controller('reports')
export class ReportsController {
    constructor(
        private readonly dashboard: DashboardService,
        private readonly recap: RecapService,
        private readonly exporter: RecapExportService,
    ) { }

    @Get('dashboard')
    getDashboard(@Query() query: DashboardQueryDto) {
        return this.dashboard.getDashboard(query.date, query.categoryId);
    }

    @Get('recap')
    getRecap(@Query() query: RecapQueryDto) {
        return this.recap.recap(query);
    }

    // Dikirim sebagai file (bukan JSON), jadi memakai @Res().
    @Get('recap/export')
    async exportRecap(@Query() query: ExportQueryDto, @Res() res: Response): Promise<void> {
        const { buffer, filename } = await this.exporter.build(query);
        res.set({
            'Content-Type': XLSX_MIME,
            'Content-Disposition': `attachment; filename="${filename}"`,
        });
        res.send(buffer);
    }

    @Get('petugas/:userId')
    getPetugasCalendar(
        @Param('userId', ParseIdPipe) userId: string,
        @Query() query: PetugasCalendarQueryDto,
    ) {
        return this.dashboard.getPetugasCalendar(userId, query.period);
    }
}