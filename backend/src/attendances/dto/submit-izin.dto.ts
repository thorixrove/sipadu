import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ID_INVALID_MESSAGE, ID_PATTERN } from '../../common/utils/id.util';
import { emptyToUndefined, trimString } from '../../common/utils/transform.util';

export class SubmitIzinDto {
    @Transform(trimString)
    @IsString()
    @MinLength(5, { message: 'Keterangan izin minimal 5 karakter.' })
    @MaxLength(300, { message: 'Keterangan izin maksimal 300 karakter.' })
    reason!: string;

    // Usulan rekan pengganti (opsional). Harus petugas aktif sekategori yang belum berjaga pada tanggal itu.
    @Transform(emptyToUndefined)
    @IsOptional()
    @Matches(ID_PATTERN, { message: ID_INVALID_MESSAGE })
    replacementId?: string;
}