import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AttendanceStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { ClockService } from '../common/clock/clock.service';
import { fromDbDate, toDbDate } from '../common/utils/date.util';
import { distanceMeters } from '../common/utils/geo.util';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { DEFAULT_OFFICE_RADIUS_METERS } from './attendance.constants';
import { MyAssignmentRecord, myAssignmentSelect } from './attendances.select';
import { SubmitHadirDto } from './dto/submit-hadir.dto';
import { SubmitIzinDto } from './dto/submit-izin.dto';
import { formatWitTime, getWindow, resolveActions } from './utils/attendance-window';
import { detectImage } from './utils/image-type';

const HISTORY_LIMIT = 10;

interface OfficeArea {
    latitude: number;
    longitude: number;
    radiusMeters: number;
}

@Injectable()
export class MyScheduleService {
    private readonly office: OfficeArea | null;

    constructor(
        private readonly prisma: PrismaService,
        private readonly clock: ClockService,
        private readonly storage: StorageService,
        config: ConfigService,
    ) {
        this.office = this.readOffice(config);
    }

    async get(userId: string) {
        const now = this.clock.now();
        const today = toDbDate(this.clock.todayWit());

        const [upcoming, past] = await Promise.all([
            this.prisma.scheduleAssignment.findFirst({
                where: { userId, schedule: { date: { gte: today } } },
                orderBy: { schedule: { date: 'asc' } },
                select: myAssignmentSelect,
            }),
            this.prisma.scheduleAssignment.findMany({
                where: { userId, schedule: { date: { lt: today } } },
                orderBy: { schedule: { date: 'desc' } },
                take: HISTORY_LIMIT,
                select: myAssignmentSelect,
            }),
        ]);

        return {
            serverTime: now.toISOString(),
            current: upcoming ? this.toView(upcoming, userId, now) : null,
            history: past.map((record) => this.toView(record, userId, now)),
        };
    }

    async submitHadir(
        userId: string,
        id: string,
        dto: SubmitHadirDto,
        photo: Express.Multer.File | undefined,
    ) {
        const assignment = await this.findOwnPending(userId, id);
        const now = this.clock.now();
        const date = fromDbDate(assignment.schedule.date);

        if (date !== this.clock.todayWit()) {
            throw new BadRequestException('Absen hanya bisa dilakukan pada hari jaga.');
        }
        const { opensAt, deadlineAt } = getWindow(date, assignment.schedule.startTime);
        if (now < opensAt) {
            throw new BadRequestException(`Absen dibuka pukul ${formatWitTime(opensAt)} WIT.`);
        }
        if (now >= deadlineAt) {
            throw new BadRequestException(
                `Batas konfirmasi (${formatWitTime(deadlineAt)} WIT) sudah lewat.`,
            );
        }

        if (!photo) {
            throw new BadRequestException('Foto bukti hadir wajib dikirim pada field "photo".');
        }
        const image = detectImage(photo.buffer);
        if (!image) {
            throw new BadRequestException('Foto harus berformat JPEG, PNG, atau WebP.');
        }
        this.assertWithinOffice(dto);

        // Nama file unik per unggahan: unggahan ganda tidak saling menimpa atau menghapus.
        const key = `attendances/${id}-${randomUUID()}.${image.extension}`;
        await this.storage.save(key, photo.buffer, image.contentType);
        try {
            await this.prisma.$transaction([
                this.prisma.attendance.create({
                    data: {
                        assignmentId: id,
                        photoKey: key,
                        latitude: dto.latitude,
                        longitude: dto.longitude,
                        checkedInAt: now,
                    },
                }),
                this.prisma.scheduleAssignment.update({
                    where: { id },
                    data: { status: AttendanceStatus.HADIR, confirmedAt: now },
                }),
            ]);
        } catch (error) {
            await this.storage.delete(key).catch(() => undefined);
            throw error;
        }

        return { id, status: AttendanceStatus.HADIR, checkedInAt: now.toISOString() };
    }

    async submitIzin(userId: string, id: string, dto: SubmitIzinDto) {
        const assignment = await this.findOwnPending(userId, id);
        const now = this.clock.now();
        const date = fromDbDate(assignment.schedule.date);

        const { deadlineAt } = getWindow(date, assignment.schedule.startTime);
        if (now >= deadlineAt) {
            throw new BadRequestException('Batas konfirmasi sudah lewat.');
        }

        await this.prisma.scheduleAssignment.update({
            where: { id },
            data: { status: AttendanceStatus.IZIN, izinReason: dto.reason, confirmedAt: now },
        });
        return { id, status: AttendanceStatus.IZIN, izinReason: dto.reason };
    }

    private async findOwnPending(userId: string, id: string) {
        const assignment = await this.prisma.scheduleAssignment.findFirst({
            where: { id, userId },
            select: {
                status: true,
                schedule: { select: { date: true, startTime: true } },
            },
        });
        if (!assignment) throw new NotFoundException('Jadwal tidak ditemukan.');
        if (assignment.status === AttendanceStatus.TIDAK_HADIR) {
            throw new ConflictException('Batas konfirmasi sudah lewat, status Anda Tidak Hadir.');
        }
        if (assignment.status !== AttendanceStatus.MENUNGGU) {
            throw new ConflictException('Anda sudah mengonfirmasi jadwal ini.');
        }
        return assignment;
    }

    private toView(record: MyAssignmentRecord, userId: string, now: Date) {
        const date = fromDbDate(record.schedule.date);
        const { startTime, endTime } = record.schedule;
        const { opensAt, deadlineAt } = getWindow(date, startTime);

        return {
            id: record.id,
            date,
            startTime,
            endTime,
            status: record.status,
            izinReason: record.izinReason,
            partners: record.schedule.assignments
                .filter((assignment) => assignment.userId !== userId)
                .map((assignment) => assignment.user.name),
            checkedInAt: record.attendance?.checkedInAt ?? null,
            hasPhoto: record.attendance !== null,
            actions: {
                ...resolveActions(record.status, date, startTime, now),
                opensAt: opensAt.toISOString(),
                deadlineAt: deadlineAt.toISOString(),
            },
        };
    }

    // Validasi radius hanya aktif bila OFFICE_LATITUDE dan OFFICE_LONGITUDE diisi di .env.
    private assertWithinOffice(location: { latitude: number; longitude: number }): void {
        if (!this.office) return;
        const distance = distanceMeters(this.office, location);
        if (distance > this.office.radiusMeters) {
            throw new BadRequestException(
                `Lokasi Anda berada di luar area kantor (maksimal ${this.office.radiusMeters} meter dari kantor).`,
            );
        }
    }

    private readOffice(config: ConfigService): OfficeArea | null {
        const latitude = config.get<string>('OFFICE_LATITUDE');
        const longitude = config.get<string>('OFFICE_LONGITUDE');
        if (!latitude || !longitude) return null;

        const office = {
            latitude: Number(latitude),
            longitude: Number(longitude),
            radiusMeters: Number(
                config.get<string>('OFFICE_RADIUS_METERS') ?? DEFAULT_OFFICE_RADIUS_METERS,
            ),
        };
        if (Object.values(office).some((value) => !Number.isFinite(value))) {
            throw new Error(
                'OFFICE_LATITUDE, OFFICE_LONGITUDE, dan OFFICE_RADIUS_METERS harus berupa angka.',
            );
        }
        return office;
    }
}