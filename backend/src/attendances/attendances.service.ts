import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceStatus, Role } from '@prisma/client';
import { AuthUser } from '../auth/types/auth-user.type';
import { fromDbDate } from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService, StoredFile } from '../storage/storage.service';

@Injectable()
export class AttendancesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly storage: StorageService,
    ) { }

    // Detail kehadiran satu penugasan untuk admin (foto dibaca terpisah lewat endpoint foto).
    async getDetail(assignmentId: string) {
        const record = await this.prisma.scheduleAssignment.findUnique({
            where: { id: assignmentId },
            select: {
                id: true,
                userId: true,
                period: true,
                status: true,
                izinReason: true,
                user: { select: { name: true, phone: true } },
                schedule: { select: { date: true, startTime: true, endTime: true } },
                attendance: { select: { checkedInAt: true, latitude: true, longitude: true } },
            },
        });
        if (!record) throw new NotFoundException('Jadwal tidak ditemukan.');

        const year = record.period.slice(0, 4);
        const izinCountThisYear = await this.prisma.scheduleAssignment.count({
            where: {
                userId: record.userId,
                status: AttendanceStatus.IZIN,
                period: { gte: `${year}-01`, lte: `${year}-12` },
            },
        });

        return {
            id: record.id,
            user: record.user,
            date: fromDbDate(record.schedule.date),
            startTime: record.schedule.startTime,
            endTime: record.schedule.endTime,
            status: record.status,
            izinReason: record.izinReason,
            izinCountThisYear,
            attendance: record.attendance,
        };
    }

    // Foto hanya boleh dilihat admin atau pemilik jadwalnya.
    async readPhoto(assignmentId: string, viewer: AuthUser): Promise<StoredFile> {
        const record = await this.prisma.scheduleAssignment.findUnique({
            where: { id: assignmentId },
            select: { userId: true, attendance: { select: { photoKey: true } } },
        });
        if (!record?.attendance) throw new NotFoundException('Foto tidak ditemukan.');
        if (viewer.role !== Role.ADMIN && record.userId !== viewer.id) {
            throw new ForbiddenException('Anda tidak memiliki akses ke foto ini.');
        }

        const file = await this.storage.read(record.attendance.photoKey);
        if (!file) throw new NotFoundException('Foto tidak ditemukan.');
        return file;
    }
}