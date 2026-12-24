import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { trimString } from '../../common/utils/transform.util';
import { SHIFT_SIZE_LIMITS, TIME_PATTERN } from '../categories.constants';

const TIME_MESSAGE = 'Jam harus berformat HH:mm, contoh 08:00.';

// Dipakai untuk tambah dan ubah kategori. Aturan jadwal boleh dikosongkan:
// saat tambah memakai nilai bawaan, saat ubah nilai yang lama dipertahankan.
export class CategoryDto {
    @Transform(trimString)
    @IsString()
    @IsNotEmpty({ message: 'Nama kategori wajib diisi.' })
    @MaxLength(50, { message: 'Nama kategori maksimal 50 karakter.' })
    name!: string;

    // Jumlah petugas yang berjaga setiap hari.
    @IsOptional()
    @Type(() => Number)
    @IsInt({ message: 'Jumlah petugas per hari harus berupa angka bulat.' })
    @Min(SHIFT_SIZE_LIMITS.min, {
        message: `Jumlah petugas per hari minimal ${SHIFT_SIZE_LIMITS.min}.`,
    })
    @Max(SHIFT_SIZE_LIMITS.max, {
        message: `Jumlah petugas per hari maksimal ${SHIFT_SIZE_LIMITS.max}.`,
    })
    shiftSize?: number;

    @IsOptional()
    @Matches(TIME_PATTERN, { message: TIME_MESSAGE })
    startTime?: string;

    @IsOptional()
    @Matches(TIME_PATTERN, { message: TIME_MESSAGE })
    endTime?: string;

    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(720)
    confirmBeforeMinutes?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(720)
    opensBeforeMinutes?: number;

    @IsOptional()
    @IsInt()
    @Min(30)
    @Max(720)
    deadlineAfterMinutes?: number;

    @IsOptional()
    @IsInt()
    @Min(30)
    @Max(720)
    remindBeforeMinutes?: number;
}