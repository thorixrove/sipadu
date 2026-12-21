import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { TIMING_LIMITS } from '../settings.constants';

const { confirmDeadline, replacementConfirm } = TIMING_LIMITS;

export class SaveTimingDto {
    @Type(() => Number)
    @IsInt({ message: 'Batas konfirmasi harus berupa angka bulat (menit).' })
    @Min(confirmDeadline.min, { message: `Batas konfirmasi minimal ${confirmDeadline.min} menit.` })
    @Max(confirmDeadline.max, { message: `Batas konfirmasi maksimal ${confirmDeadline.max} menit.` })
    confirmDeadlineMinutes!: number;

    @Type(() => Number)
    @IsInt({ message: 'Waktu konfirmasi pengganti harus berupa angka bulat (menit).' })
    @Min(replacementConfirm.min, {
        message: `Waktu konfirmasi pengganti minimal ${replacementConfirm.min} menit.`,
    })
    @Max(replacementConfirm.max, {
        message: `Waktu konfirmasi pengganti maksimal ${replacementConfirm.max} menit.`,
    })
    replacementConfirmMinutes!: number;
}