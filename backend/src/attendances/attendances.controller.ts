import { Controller, Get, Param, Res } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthUser } from '../auth/types/auth-user.type';
import { AttendancesService } from './attendances.service';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';

@Controller('attendances')
export class AttendancesController {
    constructor(private readonly attendances: AttendancesService) { }

    @Roles(Role.ADMIN)
    @Get(':assignmentId')
    detail(@Param('assignmentId', ParseIdPipe) assignmentId: string) {
        return this.attendances.getDetail(assignmentId);
    }

    // Dibuka admin atau pemilik jadwal. Dikirim sebagai gambar (bukan JSON).
    @Get(':assignmentId/photo')
    async photo(
        @Param('assignmentId', ParseIdPipe) assignmentId: string,
        @CurrentUser() user: AuthUser,
        @Res() res: Response,
    ): Promise<void> {
        const file = await this.attendances.readPhoto(assignmentId, user);
        res.set({ 'Content-Type': file.contentType, 'Cache-Control': 'private, max-age=3600' });
        res.send(file.data);
    }
}