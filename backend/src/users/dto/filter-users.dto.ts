import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { ID_INVALID_MESSAGE, ID_PATTERN } from '../../common/utils/id.util';
import { emptyToUndefined } from '../../common/utils/transform.util';

// Filter daftar petugas; dipakai oleh daftar (QueryUsersDto) dan ekspor Excel.
export class FilterUsersDto {
    @Transform(emptyToUndefined)
    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;

    @Transform(emptyToUndefined)
    @IsOptional()
    @Matches(ID_PATTERN, { message: ID_INVALID_MESSAGE })
    categoryId?: string;
}