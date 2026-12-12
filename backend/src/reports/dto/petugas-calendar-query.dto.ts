import { Transform } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';
import { PERIOD_PATTERN } from '../../common/utils/date.util';
import { emptyToUndefined } from '../../common/utils/transform.util';

export class PetugasCalendarQueryDto {
    // Bila kosong: bulan berjalan.
    @Transform(emptyToUndefined)
    @IsOptional()
    @Matches(PERIOD_PATTERN, { message: 'Periode harus berformat YYYY-MM, contoh 2026-12.' })
    period?: string;
}