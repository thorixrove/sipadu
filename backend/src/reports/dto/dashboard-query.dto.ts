import { Transform } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';
import { DATE_PATTERN } from '../../common/utils/date.util';
import { emptyToUndefined } from '../../common/utils/transform.util';

export class DashboardQueryDto {
    // Tanggal untuk tabel "petugas hari ini". Bila kosong: hari ini (WIT).
    @Transform(emptyToUndefined)
    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Tanggal harus berformat YYYY-MM-DD.' })
    date?: string;
}