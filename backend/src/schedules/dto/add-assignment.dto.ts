import { IsBoolean, IsOptional, Matches } from 'class-validator';
import { DATE_PATTERN } from '../../common/utils/date.util';
import { ID_INVALID_MESSAGE, ID_PATTERN } from '../../common/utils/id.util';

export class AddAssignmentDto {
  @Matches(DATE_PATTERN, { message: 'Tanggal harus berformat YYYY-MM-DD.' })
  date!: string;

  // Jadwal milik kategori ini; petugas yang dipilih harus anggota kategori yang sama.
  @Matches(ID_PATTERN, { message: 'Kategori wajib dipilih.' })
  categoryId!: string;


  @Matches(ID_PATTERN, { message: ID_INVALID_MESSAGE })
  userId!: string;

  // true = abaikan aturan maksimal 1 jaga per bulan.
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}