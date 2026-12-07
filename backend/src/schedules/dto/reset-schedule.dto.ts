import { Matches } from 'class-validator';
import { PERIOD_PATTERN } from '../../common/utils/date.util';

export class ResetScheduleDto {
  @Matches(PERIOD_PATTERN, { message: 'Periode harus berformat YYYY-MM, contoh 2026-12.' })
  period!: string;
}