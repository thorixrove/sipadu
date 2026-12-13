import { NotificationStatus, NotificationType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { emptyToUndefined } from '../../common/utils/transform.util';

export class QueryNotificationsDto {
    @Transform(emptyToUndefined)
    @IsOptional()
    @IsEnum(NotificationStatus)
    status?: NotificationStatus;

    @Transform(emptyToUndefined)
    @IsOptional()
    @IsEnum(NotificationType)
    type?: NotificationType;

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