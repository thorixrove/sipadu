import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimString } from '../../common/utils/transform.util';

// Dipakai untuk tambah dan ubah nama kategori.
export class CategoryDto {
    @Transform(trimString)
    @IsString()
    @IsNotEmpty({ message: 'Nama kategori wajib diisi.' })
    @MaxLength(50, { message: 'Nama kategori maksimal 50 karakter.' })
    name!: string;
}