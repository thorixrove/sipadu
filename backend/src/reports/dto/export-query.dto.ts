import { OmitType } from '@nestjs/mapped-types';
import { RecapQueryDto } from './recap-query.dto';

// Ekspor memuat semua baris, jadi tanpa page dan limit.
export class ExportQueryDto extends OmitType(RecapQueryDto, ['page', 'limit'] as const) { }