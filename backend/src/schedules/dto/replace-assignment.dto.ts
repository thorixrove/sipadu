import { IsBoolean, IsOptional, Matches } from 'class-validator';
import { ID_INVALID_MESSAGE, ID_PATTERN } from '../../common/utils/id.util';

export class ReplaceAssignmentDto {
  @Matches(ID_PATTERN, { message: ID_INVALID_MESSAGE })
  userId!: string;

  // true = abaikan aturan maksimal 1 jaga per bulan.
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}