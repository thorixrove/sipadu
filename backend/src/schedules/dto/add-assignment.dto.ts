import { IsBoolean, IsOptional, IsUUID, Matches } from 'class-validator';
import { DATE_PATTERN } from '../../common/utils/date.util';

export class AddAssignmentDto {
  @Matches(DATE_PATTERN, { message: 'Tanggal harus berformat YYYY-MM-DD.' })
  date!: string;

  @IsUUID()
  userId!: string;

  // true = abaikan aturan maksimal 1 jaga per bulan.
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}