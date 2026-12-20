import { Matches } from 'class-validator';
import { PERIOD_PATTERN } from '../../common/utils/date.util';
import { ID_PATTERN } from '../../common/utils/id.util';

export class ResetScheduleDto {
  @Matches(PERIOD_PATTERN, { message: 'Periode harus berformat YYYY-MM, contoh 2026-12.' })
  period!: string;

  @Matches(ID_PATTERN, { message: 'Kategori wajib dipilih.' })
  categoryId!: string;
}