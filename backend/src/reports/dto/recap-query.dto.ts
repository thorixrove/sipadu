import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { emptyToUndefined } from '../../common/utils/transform.util';
import { RecapScope } from '../utils/report-range';

export class RecapQueryDto {
    @IsOptional()
    @IsIn(['monthly', 'quarterly', 'yearly'], {
        message: 'scope harus monthly, quarterly, atau yearly.',
    })
    scope: RecapScope = 'monthly';

    // Bila kosong: tahun, bulan, atau triwulan saat ini.
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(2000)
    @Max(2100)
    year?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(12)
    month?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(4)
    quarter?: number;

    @Transform(emptyToUndefined)
    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit: number = 10;
}