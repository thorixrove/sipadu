import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class ReplaceAssignmentDto {
  @IsUUID()
  userId!: string;

  // true = abaikan aturan maksimal 1 jaga per bulan.
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}