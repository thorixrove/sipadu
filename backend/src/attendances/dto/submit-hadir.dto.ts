import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

// Dikirim bersama file foto (multipart), jadi nilai angka tiba sebagai teks lalu diubah.
export class SubmitHadirDto {
    @Type(() => Number)
    @IsNumber({}, { message: 'Lokasi (latitude) wajib diisi.' })
    @Min(-90)
    @Max(90)
    latitude!: number;

    @Type(() => Number)
    @IsNumber({}, { message: 'Lokasi (longitude) wajib diisi.' })
    @Min(-180)
    @Max(180)
    longitude!: number;
}