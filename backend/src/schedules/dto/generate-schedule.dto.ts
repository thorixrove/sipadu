import { ArrayMaxSize, IsArray, IsBoolean, IsOptional, Matches } from 'class-validator';
import { DATE_PATTERN, PERIOD_PATTERN } from '../../common/utils/date.util';
import { ID_PATTERN } from '../../common/utils/id.util';

export class GenerateScheduleDto {
  @Matches(PERIOD_PATTERN, { message: 'Periode harus berformat YYYY-MM, contoh 2026-12.' })
  period!: string;

  // Kategori petugas yang jadwalnya dibuat.
  @Matches(ID_PATTERN, { message: 'Kategori wajib dipilih.' })
  categoryId!: string;

  // Tanggal yang dikecualikan (libur nasional, cuti bersama, dll).
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(31)
  @Matches(DATE_PATTERN, { each: true, message: 'Tanggal libur harus berformat YYYY-MM-DD.' })
  excludeDates?: string[];

  // Secara bawaan hanya Senin-Jumat.
  @IsOptional()
  @IsBoolean()
  includeWeekends?: boolean;
}