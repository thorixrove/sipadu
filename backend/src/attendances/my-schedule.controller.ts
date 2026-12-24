import {
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    Post,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthUser } from '../auth/types/auth-user.type';
import { MAX_PHOTO_BYTES } from './attendance.constants';
import { SubmitHadirDto } from './dto/submit-hadir.dto';
import { SubmitIzinDto } from './dto/submit-izin.dto';
import { MyScheduleService } from './my-schedule.service';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';

// Khusus petugas: melihat jadwal sendiri, konfirmasi hadir (foto + lokasi) atau izin.
@Roles(Role.PETUGAS)
@Controller('my-schedule')
export class MyScheduleController {
    constructor(private readonly mySchedule: MyScheduleService) { }

    @Get()
    get(@CurrentUser() user: AuthUser) {
        return this.mySchedule.get(user.id);
    }

    // Rekan yang boleh diusulkan sebagai pengganti saat mengajukan izin.
    @Get(':id/replacements')
    replacements(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string) {
        return this.mySchedule.replacementCandidates(user.id, id);
    }

    @Post(':id/konfirmasi')
    @HttpCode(200)
    confirm(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string) {
        return this.mySchedule.confirmPresence(user.id, id);
    }

    @Post(':id/hadir')
    @HttpCode(200)
    @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_BYTES } }))
    hadir(
        @CurrentUser() user: AuthUser,
        @Param('id', ParseIdPipe) id: string,
        @Body() dto: SubmitHadirDto,
        @UploadedFile() photo: Express.Multer.File | undefined,
    ) {
        return this.mySchedule.submitHadir(user.id, id, dto, photo);
    }

    @Post(':id/izin')
    @HttpCode(200)
    izin(
        @CurrentUser() user: AuthUser,
        @Param('id', ParseIdPipe) id: string,
        @Body() dto: SubmitIzinDto,
    ) {
        return this.mySchedule.submitIzin(user.id, id, dto);
    }
}