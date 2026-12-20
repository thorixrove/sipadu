import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { PERIOD_PATTERN } from '../../common/utils/date.util';
import { emptyToUndefined } from '../../common/utils/transform.util';
import { ID_INVALID_MESSAGE, ID_PATTERN } from '../../common/utils/id.util';

export class QuerySchedulesDto {
  // Bila kosong, memakai bulan berjalan.
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(PERIOD_PATTERN, { message: 'Periode harus berformat YYYY-MM, contoh 2026-12.' })
  period?: string;

  // Bila kosong, menampilkan jadwal semua kategori.
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(ID_PATTERN, { message: ID_INVALID_MESSAGE })
  categoryId?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;
}