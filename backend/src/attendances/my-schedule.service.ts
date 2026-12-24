import {
    BadRequestException,
    ConflictException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AttendanceStatus, NotificationType, Prisma, Role } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { ClockService } from '../common/clock/clock.service';
import { fromDbDate, toDbDate } from '../common/utils/date.util';
import { distanceMeters } from '../common/utils/geo.util';
import { izinAdminMessage } from '../notifications/message-templates';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { DEFAULT_OFFICE_RADIUS_METERS } from './attendance.constants';
import { MyAssignmentRecord, myAssignmentSelect } from './attendances.select';
import { SubmitHadirDto } from './dto/submit-hadir.dto';
import { SubmitIzinDto } from './dto/submit-izin.dto';
import { formatWitTime, getWindow, resolveActions, shiftEndInstant, timingSelect, type TimingRules } from './utils/attendance-window';
import { detectImage } from './utils/image-type';
import { SettingsService } from '../settings/settings.service';
import { type AbsentAssignment, ScheduleSwapService, type SwapResult } from './schedule-swap.service';

const HISTORY_LIMIT = 10;

interface OfficeArea {
    latitude: number;
    longitude: number;
    radiusMeters: number;
}

// Penugasan milik petugas yang masih menunggu konfirmasi (dipakai alur izin).
interface PendingAssignment {
    scheduleId: string;
    user: { name: string };
    schedule: {
        date: Date;
        startTime: string;
        endTime: string;
        categoryId: string;
        category: { name: string } & TimingRules;
    };
}

@Injectable()
export class MyScheduleService {
    private readonly logger = new Logger(MyScheduleService.name);
    private readonly office: OfficeArea | null;
    private readonly appUrl: string;

    constructor(
        private readonly prisma: PrismaService,
        private readonly clock: ClockService,
        private readonly storage: StorageService,
        private readonly notifications: NotificationsService,
        private readonly settings: SettingsService,
        private readonly swapper: ScheduleSwapService,
        config: ConfigService,
    ) {
        this.office = this.readOffice(config);
        this.appUrl = config.get<string>('FRONTEND_URL') ?? '';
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

        // Shift malam yang dimulai kemarin dan belum selesai tetap menjadi jadwal aktif.
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        const last = await this.prisma.scheduleAssignment.findFirst({
            where: { userId, schedule: { date: yesterday } },
            select: myAssignmentSelect,
        });
        const running =
            last &&
            last.schedule.endTime <= last.schedule.startTime &&
            now < shiftEndInstant(fromDbDate(last.schedule.date), last.schedule.startTime, last.schedule.endTime);
        const active = running ? last : upcoming;

        return {
            serverTime: now.toISOString(),
            current: active ? this.toView(active, userId, now) : null,
            history: past.filter((record) => record.id !== active?.id).map((record) => this.toView(record, userId, now)),
        };
    }

    // Langkah 1: menyatakan akan hadir. Status tetap MENUNGGU sampai absen foto + lokasi.
    async confirmPresence(userId: string, id: string) {
        const assignment = await this.findOwnPending(userId, id);
        const now = this.clock.now();
        const date = fromDbDate(assignment.schedule.date);

        const { confirmBy } = getWindow(date, assignment.schedule.startTime, assignment.deadlineAt, assignment.schedule.category);
        if (now >= confirmBy) {
            throw new BadRequestException('Batas konfirmasi sudah lewat.');
        }

        await this.prisma.scheduleAssignment.update({
            where: { id },
            data: { presenceConfirmedAt: now },
        });
        return { id, presenceConfirmed: true };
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

        if (!assignment.presenceConfirmedAt) {
            throw new BadRequestException('Konfirmasi kehadiran terlebih dahulu sebelum absen.');
        }
        const { opensAt, deadlineAt } = getWindow(date, assignment.schedule.startTime, assignment.deadlineAt, assignment.schedule.category);
        if (now < opensAt) {
            throw new BadRequestException(`Absen dibuka pukul ${formatWitTime(opensAt)} WIT.`);
        }
        if (now >= deadlineAt) {
            throw new BadRequestException(
                `Batas absen (${formatWitTime(deadlineAt)} WIT) sudah lewat.`,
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

        if (assignment.presenceConfirmedAt) {
            throw new ConflictException('Izin tidak bisa diajukan setelah konfirmasi kehadiran.');
        }
        const { confirmBy } = getWindow(date, assignment.schedule.startTime, assignment.deadlineAt, assignment.schedule.category);
        if (now >= confirmBy) {
            throw new BadRequestException('Batas konfirmasi sudah lewat.');
        }

        const replacement = dto.replacementId
            ? await this.resolveReplacement(userId, assignment, dto.replacementId)
            : null;

        await this.prisma.scheduleAssignment.update({
            where: { id },
            data: {
                status: AttendanceStatus.IZIN,
                izinReason: dto.reason,
                confirmedAt: now,
                replacementId: replacement?.id ?? null,
            },
        });

        // Posisi jaganya langsung ditukar dengan petugas yang belum berjaga (dipilih acak; usulan pengganti
        // didahulukan bila memenuhi syarat). Bila tidak ada yang bisa ditukar, admin diminta menyesuaikan manual.
        const absent: AbsentAssignment = {
            id,
            userId,
            period: assignment.period,
            replacementId: replacement?.id ?? null,
            user: assignment.user,
            schedule: { id: assignment.scheduleId, ...assignment.schedule },
        };
        const swap = await this.trySwap(absent, now);
        if (swap.swapped) {
            await this.swapper.notifySwap(absent, swap, 'IZIN');
        } else {
            await this.notifyAdmins(id, assignment, dto.reason, replacement?.name ?? null);
        }
        return {
            id,
            status: AttendanceStatus.IZIN,
            izinReason: dto.reason,
            replacement,
            // Hasil tukar: nama pengganti dan tanggal jaga baru petugas ini (null bila tidak ada yang ditukar).
            swap: swap.swapped ? { with: swap.replacement.name, movedTo: swap.moved.date } : null,
        };
    }

    // Izin sudah tersimpan; gagal menukar tidak menggagalkan izin.
    private async trySwap(absent: AbsentAssignment, now: Date): Promise<SwapResult> {
        try {
            const { replacementConfirmMinutes } = await this.settings.getTiming();
            const today = this.clock.todayWit();
            return await this.prisma.$transaction((tx) =>
                this.swapper.swapInTransaction(tx, absent, { now, today, replacementConfirmMinutes }),
            );
        } catch (error) {
            this.logger.error('Gagal menukar jadwal otomatis untuk izin.', error as Error);
            return { swapped: false };
        }
    }

    // Rekan yang boleh diusulkan sebagai pengganti: petugas aktif sekategori yang belum berjaga pada tanggal itu.
    async replacementCandidates(userId: string, id: string) {
        const assignment = await this.findOwnPending(userId, id);
        return this.prisma.user.findMany({
            where: this.eligibleReplacementWhere(userId, assignment),
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
        });
    }

    private async findOwnPending(userId: string, id: string) {
        const assignment = await this.prisma.scheduleAssignment.findFirst({
            where: { id, userId },
            select: {
                status: true,
                scheduleId: true,
                period: true,
                deadlineAt: true,
                presenceConfirmedAt: true,
                user: { select: { name: true } },
                schedule: {
                    select: {
                        date: true,
                        startTime: true,
                        endTime: true,
                        categoryId: true,
                        category: { select: { name: true, ...timingSelect } },
                    },
                },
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

    private eligibleReplacementWhere(userId: string, assignment: PendingAssignment): Prisma.UserWhereInput {
        return {
            role: Role.PETUGAS,
            isActive: true,
            categoryId: assignment.schedule.categoryId,
            id: { not: userId },
            // Yang sudah punya jadwal pada tanggal itu tidak bisa menggantikan (mencegah jadwal bentrok).
            assignments: { none: { schedule: { date: assignment.schedule.date } } },
        };
    }

    private async resolveReplacement(userId: string, assignment: PendingAssignment, replacementId: string) {
        const found = await this.prisma.user.findFirst({
            where: { ...this.eligibleReplacementWhere(userId, assignment), id: replacementId },
            select: { id: true, name: true },
        });
        if (!found) {
            throw new BadRequestException(
                'Pengganti tidak memenuhi syarat: harus petugas aktif sekategori yang belum berjaga pada tanggal tersebut.',
            );
        }
        return found;
    }

    // Memberi tahu semua admin lewat WhatsApp agar jadwal disesuaikan manual.
    private async notifyAdmins(
        assignmentId: string,
        assignment: PendingAssignment,
        reason: string,
        replacement: string | null,
    ): Promise<void> {
        try {
            const admins = await this.prisma.user.findMany({
                where: { role: Role.ADMIN, isActive: true },
                select: { id: true, phone: true },
            });
            const message = izinAdminMessage(
                {
                    petugas: assignment.user.name,
                    category: assignment.schedule.category.name,
                    date: fromDbDate(assignment.schedule.date),
                    startTime: assignment.schedule.startTime,
                    endTime: assignment.schedule.endTime,
                    reason,
                    replacement,
                    appUrl: this.appUrl,
                },
                await this.settings.getTemplate('IZIN_ADMIN'),
            );
            await this.notifications.enqueue(
                admins.map((admin) => ({
                    userId: admin.id,
                    type: NotificationType.IZIN_ADMIN,
                    target: admin.phone,
                    message,
                    dedupeKey: `izin:${assignmentId}:${admin.id}`,
                })),
            );
        } catch (error) {
            // Izin sudah tersimpan; gagal membuat notifikasi tidak boleh menggagalkan permintaan petugas.
            this.logger.error('Gagal membuat notifikasi izin untuk admin.', error as Error);
        }
    }

    private toView(record: MyAssignmentRecord, userId: string, now: Date) {
        const date = fromDbDate(record.schedule.date);
        const { startTime, endTime } = record.schedule;
        const { opensAt, confirmBy, deadlineAt } = getWindow(date, startTime, record.deadlineAt, record.schedule.category);

        return {
            id: record.id,
            date,
            startTime,
            endTime,
            status: record.status,
            presenceConfirmed: record.presenceConfirmedAt !== null,
            izinReason: record.izinReason,
            replacement: record.replacement?.name ?? null,
            autoPlotted: record.autoPlotted,
            // Hanya rekan yang benar-benar berjaga. Petugas yang izin atau tidak hadir sudah digantikan,
            // jadi tidak ditampilkan lagi sebagai rekan.
            partners: record.schedule.assignments
                .filter((assignment) => assignment.userId !== userId)
                .filter(
                    (assignment) =>
                        assignment.status !== AttendanceStatus.IZIN &&
                        assignment.status !== AttendanceStatus.TIDAK_HADIR,
                )
                .map((assignment) => assignment.user.name),
            checkedInAt: record.attendance?.checkedInAt ?? null,
            hasPhoto: record.attendance !== null,
            actions: {
                ...resolveActions(
                    record.status,
                    date,
                    startTime,
                    now,
                    record.deadlineAt,
                    record.presenceConfirmedAt !== null,
                    record.schedule.category,
                ),
                opensAt: opensAt.toISOString(),
                confirmBy: confirmBy.toISOString(),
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