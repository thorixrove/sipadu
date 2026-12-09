import { Injectable } from '@nestjs/common';
import { todayWit } from '../utils/date.util';

// Satu-satunya sumber waktu untuk logika absensi, agar mudah diuji dengan waktu palsu.
@Injectable()
export class ClockService {
    now(): Date {
        return new Date();
    }

    todayWit(): string {
        return todayWit(this.now());
    }
}