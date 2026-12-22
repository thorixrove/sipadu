import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Role, AttendanceStatus, } from '@prisma/client';
import {
  currentPeriod,
  datesInPeriod,
  fromDbDate,
  isWeekend,
  periodRange,
  toDbDate,
  todayWit,
} from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { GenerateScheduleDto } from './dto/generate-schedule.dto';
import { PlanDay, buildSchedulePlan } from './utils/schedule-planner';

export interface GenerateResult {
  period: string;
  createdDays: number;
  createdAssignments: number;
  unfilledDates: string[];
  // Jumlah petugas yang masih kurang agar semua tanggal terisi.
  shortage: number;
  message: string;
}

interface ExistingSchedule {
  id: string;
  assignmentCount: number;
}

@Injectable()
export class ScheduleGeneratorService {
  constructor(private readonly prisma: PrismaService) { }

  async generate(dto: GenerateScheduleDto): Promise<GenerateResult> {
    const { period, categoryId } = dto;
    if (period < currentPeriod()) {
      throw new BadRequestException('Tidak bisa membuat jadwal untuk bulan yang sudah lewat.');
    }
    // Aturan jadwal (jumlah petugas per hari dan jam) mengikuti kategori.
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { shiftSize: true, startTime: true, endTime: true },
    });
    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan.');
    }

    const workDates = this.resolveWorkDates(dto);
    if (workDates.length === 0) {
      throw new BadRequestException(
        'Tidak ada tanggal jaga yang bisa dijadwalkan pada periode ini.',
      );
    }

    // Tanggal yang sudah punya jadwal tidak ditimpa. Petugas yang sudah jaga bulan ini tidak dipilih lagi.
    const { start, end } = periodRange(period);
    const schedules = await this.prisma.schedule.findMany({
      where: { date: { gte: start, lte: end }, categoryId },
      select: { id: true, date: true, assignments: { select: { userId: true } } },
    });
    const existingByDate = new Map<string, ExistingSchedule>();
    const busyUserIds = new Set<string>();
    for (const schedule of schedules) {
      existingByDate.set(fromDbDate(schedule.date), {
        id: schedule.id,
        assignmentCount: schedule.assignments.length,
      });
      schedule.assignments.forEach((assignment) => busyUserIds.add(assignment.userId));
    }

    const slots = workDates
      .map((date) => ({
        date,
        needed: category.shiftSize - (existingByDate.get(date)?.assignmentCount ?? 0),
      }))
      .filter((slot) => slot.needed > 0);
    if (slots.length === 0) {
      throw new BadRequestException('Semua tanggal jaga pada periode ini sudah terisi.');
    }

    const petugas = await this.prisma.user.findMany({
      where: { role: Role.PETUGAS, isActive: true, categoryId, id: { notIn: [...busyUserIds] } },
      select: { id: true },
    });

    const history = await this.findDutyHistory(
      petugas.map((user) => user.id),
      start,
    );

    const plan = buildSchedulePlan({
      slots,
      candidates: petugas.map((user) => ({
        id: user.id,
        lastDutyDate: history.get(user.id)?.lastDate ?? null,
        dutyCount: history.get(user.id)?.count ?? 0,
      })),
    });
    await this.persist(plan.days, existingByDate, period, categoryId, category);

    const totalNeeded = slots.reduce((sum, slot) => sum + slot.needed, 0);
    const shortage = Math.max(0, totalNeeded - petugas.length);
    const createdAssignments = plan.days.reduce((sum, day) => sum + day.userIds.length, 0);

    return {
      period,
      createdDays: plan.days.length,
      createdAssignments,
      unfilledDates: plan.unfilledDates,
      shortage,
      message: this.buildMessage(
        plan.days.length,
        createdAssignments,
        plan.unfilledDates.length,
        shortage,
      ),
    };
  }

  // Hari kerja yang bisa diisi: mulai hari ini, bukan tanggal libur, dan Senin-Jumat (kecuali diminta lain).
  private resolveWorkDates(dto: GenerateScheduleDto): string[] {
    const today = todayWit();
    const excluded = new Set(dto.excludeDates ?? []);
    return datesInPeriod(dto.period).filter(
      (date) =>
        date >= today && !excluded.has(date) && (dto.includeWeekends === true || !isWeekend(date)),
    );
  }

  // Riwayat jaga 12 bulan sebelum periode ini: tanggal terakhir dan jumlahnya. Izin tidak dihitung
  // karena tugasnya dialihkan. Dipakai agar beban jaga merata antarpetugas.
  private async findDutyHistory(
    userIds: string[],
    before: Date,
  ): Promise<Map<string, { lastDate: string; count: number }>> {
    const since = new Date(before);
    since.setUTCFullYear(since.getUTCFullYear() - 1);
    const past = await this.prisma.scheduleAssignment.findMany({
      where: {
        userId: { in: userIds },
        status: { not: AttendanceStatus.IZIN },
        schedule: { date: { gte: since, lt: before } },
      },
      select: { userId: true, schedule: { select: { date: true } } },
      orderBy: { schedule: { date: 'desc' } },
    });
    const history = new Map<string, { lastDate: string; count: number }>();
    for (const row of past) {
      const entry = history.get(row.userId);
      if (entry) entry.count += 1;
      else history.set(row.userId, { lastDate: fromDbDate(row.schedule.date), count: 1 });
    }
    return history;
  }

  private async persist(
    days: PlanDay[],
    existingByDate: Map<string, ExistingSchedule>,
    period: string,
    categoryId: string,
    hours: { startTime: string; endTime: string },
  ): Promise<void> {
    if (days.length === 0) return;

    const operations = days.map((day) => {
      const existing = existingByDate.get(day.date);
      if (existing) {
        return this.prisma.scheduleAssignment.createMany({
          data: day.userIds.map((userId) => ({ scheduleId: existing.id, userId, period })),
        });
      }
      return this.prisma.schedule.create({
        data: {
          date: toDbDate(day.date),
          categoryId,
          startTime: hours.startTime,
          endTime: hours.endTime,
          assignments: { create: day.userIds.map((userId) => ({ userId, period })) },
        },
        select: { id: true },
      });
    });
    await this.prisma.$transaction(operations);
  }

  private buildMessage(
    days: number,
    assignments: number,
    unfilled: number,
    shortage: number,
  ): string {
    if (days === 0) {
      return `Belum ada jadwal yang terbentuk: petugas aktif kurang ${shortage} orang.`;
    }
    const base = `Jadwal berhasil dibuat: ${days} hari, ${assignments} penugasan.`;
    if (unfilled === 0) return base;
    return `${base} ${unfilled} hari belum terisi karena petugas aktif kurang ${shortage} orang (setiap petugas maksimal 1 kali jaga per bulan).`;
  }
}