import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { AttendanceSweeperService } from './attendance-sweeper.service';

// Sebelum permintaan diproses, pastikan status Tidak Hadir sudah dihitung (maksimal 1x per menit).
@Injectable()
export class LazySweepInterceptor implements NestInterceptor {
    constructor(private readonly sweeper: AttendanceSweeperService) { }

    async intercept(_context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
        await this.sweeper.sweepIfDue();
        return next.handle();
    }
}