import { AttendanceStatus, NotificationType } from '@prisma/client';
import { isPastDeadline } from '../attendances/utils/attendance-window';
import { TODAY_REMINDER_TIME, TOMORROW_REMINDER_TIME } from './notification.constants';
import { groupSchedule, todayReminder, tomorrowReminder } from './message-templates';
import type { TemplateKey } from './message-template-defaults';

export interface PlanAssignment {
    id: string;
    userId: string;
    name: string;
    phone: string;
    isActive: boolean;
    status: AttendanceStatus;
    // Hasil plotting/tukar jadwal otomatis. Bila punya batas konfirmasi khusus (terjadi pada hari jaga itu sendiri),
    // tidak diberi pengingat biasa karena sudah menerima pesan penunjukan; untuk tanggal mendatang pengingat biasa tetap dikirim.
    autoPlotted: boolean;
    deadlineAt: Date | null;
    // Jadwal (tanggal + kategori) tempat petugas bertugas; rekan jaga dan pesan grup dikelompokkan per jadwal.
    scheduleId: string;
    category: string;
    date: string;
    startTime: string;
    endTime: string;
}

export interface NewNotification {
    userId: string | null;
    type: NotificationType;
    target: string;
    message: string;
    // Kunci unik: notifikasi yang sama tidak pernah dibuat dua kali.
    dedupeKey: string;
}

export interface PlanInput {
    now: Date;
    today: string;
    tomorrow: string;
    // Semua penugasan pada hari ini dan besok.
    assignments: PlanAssignment[];
    groupTarget: string | null;
    appUrl: string;
    // Isi template dari pengaturan admin; yang tidak diisi memakai template bawaan.
    templates?: Partial<Record<TemplateKey, string>>;
}

const WIT_OFFSET_MS = 9 * 60 * 60 * 1000;

function witMinutes(now: Date): number {
    const shifted = new Date(now.getTime() + WIT_OFFSET_MS);
    return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

function toMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
}

// Menentukan notifikasi yang SUDAH waktunya dikirim dan belum pernah dibuat.
// Bersifat idempoten: aman dipanggil berulang (dedupeKey mencegah pesan ganda), dan otomatis
// menyusul bila server sempat mati atau tertidur saat jam kirim.
export function planNotifications(input: PlanInput): NewNotification[] {
    const { now, today, tomorrow, assignments, groupTarget, appUrl, templates } = input;
    const minutes = witMinutes(now);
    const result: NewNotification[] = [];

    const namesOn = (date: string) => assignments.filter((a) => a.date === date);

    const dutyInput = (assignment: PlanAssignment) => ({
        name: assignment.name,
        date: assignment.date,
        startTime: assignment.startTime,
        endTime: assignment.endTime,
        partners: assignments
            .filter((other) => other.scheduleId === assignment.scheduleId)
            .filter((other) => other.id !== assignment.id)
            // Rekan yang izin atau tidak hadir sudah digantikan, jadi tidak disebut sebagai rekan jaga.
            .filter(
                (other) =>
                    other.status !== AttendanceStatus.IZIN && other.status !== AttendanceStatus.TIDAK_HADIR,
            )
            .map((other) => other.name),
        appUrl,
    });

    if (minutes >= toMinutes(TODAY_REMINDER_TIME)) {
        // Setelah batas konfirmasi, pengingat tidak ada gunanya lagi.
        const open = namesOn(today).filter(
            (a) => !(a.autoPlotted && a.deadlineAt) && !isPastDeadline(a.date, a.startTime, now, a.deadlineAt),
        );

        for (const assignment of open) {
            if (!assignment.isActive || assignment.status !== AttendanceStatus.MENUNGGU) continue;
            result.push({
                userId: assignment.userId,
                type: NotificationType.JADWAL_PRIBADI,
                target: assignment.phone,
                message: todayReminder(dutyInput(assignment), templates?.PRIBADI_HARI_H),
                dedupeKey: `pribadi:${assignment.id}:hari-h`,
            });
        }

        // Satu pesan grup untuk setiap jadwal (tiap kategori punya jadwalnya sendiri).
        const bySchedule = new Map<string, PlanAssignment[]>();
        // Grup memuat semua yang masih berjaga, termasuk pengganti hasil plotting.
        const onDuty = namesOn(today).filter(
            (a) => a.status !== AttendanceStatus.TIDAK_HADIR && !isPastDeadline(a.date, a.startTime, now),
        );
        for (const item of onDuty) {
            bySchedule.set(item.scheduleId, [...(bySchedule.get(item.scheduleId) ?? []), item]);
        }
        if (groupTarget) {
            for (const [scheduleId, members] of bySchedule) {
                result.push({
                    userId: null,
                    type: NotificationType.JADWAL_GRUP,
                    target: groupTarget,
                    message: groupSchedule(
                        {
                            date: today,
                            category: members[0].category,
                            startTime: members[0].startTime,
                            endTime: members[0].endTime,
                            people: members.map((a) => ({
                                name: a.name,
                                izin: a.status === AttendanceStatus.IZIN,
                            })),
                        },
                        templates?.GRUP,
                    ),
                    dedupeKey: `grup:${scheduleId}`,
                });
            }
        }
    }

    if (minutes >= toMinutes(TOMORROW_REMINDER_TIME)) {
        for (const assignment of namesOn(tomorrow)) {
            if (!assignment.isActive || assignment.status !== AttendanceStatus.MENUNGGU) continue;
            result.push({
                userId: assignment.userId,
                type: NotificationType.JADWAL_PRIBADI,
                target: assignment.phone,
                message: tomorrowReminder(dutyInput(assignment), templates?.PRIBADI_H_MIN_1),
                dedupeKey: `pribadi:${assignment.id}:h-1`,
            });
        }
    }

    return result;
}