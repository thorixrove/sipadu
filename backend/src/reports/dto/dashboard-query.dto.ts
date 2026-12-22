import { Transform } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';
import { DATE_PATTERN } from '../../common/utils/date.util';
import { emptyToUndefined } from '../../common/utils/transform.util';
import { ID_INVALID_MESSAGE, ID_PATTERN } from '../../common/utils/id.util';

export class DashboardQueryDto {
    // Tanggal untuk tabel "petugas hari ini". Bila kosong: hari ini (WIT).
    @Transform(emptyToUndefined)
    @IsOptional()
    @Matches(DATE_PATTERN, { message: 'Tanggal harus berformat YYYY-MM-DD.' })
    date?: string;

    // Bila kosong: semua kategori.
    @Transform(emptyToUndefined)
    @IsOptional()
    @Matches(ID_PATTERN, { message: ID_INVALID_MESSAGE })
    categoryId?: string;
}