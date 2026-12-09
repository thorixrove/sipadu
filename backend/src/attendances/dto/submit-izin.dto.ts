import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trimString } from '../../common/utils/transform.util';

export class SubmitIzinDto {
    @Transform(trimString)
    @IsString()
    @MinLength(5, { message: 'Keterangan izin minimal 5 karakter.' })
    @MaxLength(300, { message: 'Keterangan izin maksimal 300 karakter.' })
    reason!: string;
}