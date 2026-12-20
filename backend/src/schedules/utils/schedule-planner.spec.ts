import { PlanCandidate, buildSchedulePlan } from './schedule-planner';

const noShuffle = () => 0.999999;

function candidates(
  count: number,
  lastDuty: Record<string, string | null> = {},
  dutyCount: Record<string, number> = {},
): PlanCandidate[] {
  return Array.from({ length: count }, (_, index) => {
    const id = `u${index + 1}`;
    return { id, lastDutyDate: lastDuty[id] ?? null, dutyCount: dutyCount[id] ?? 0 };
  });
}

describe('buildSchedulePlan', () => {
  it('membagi 2 petugas per hari dan tiap petugas hanya sekali', () => {
    const plan = buildSchedulePlan({
      slots: [
        { date: '2026-12-01', needed: 2 },
        { date: '2026-12-02', needed: 2 },
        { date: '2026-12-03', needed: 2 },
      ],
      candidates: candidates(6),
      random: noShuffle,
    });

    expect(plan.days).toHaveLength(3);
    expect(plan.days.every((day) => day.userIds.length === 2)).toBe(true);
    const all = plan.days.flatMap((day) => day.userIds);
    expect(new Set(all).size).toBe(6);
    expect(plan.unfilledDates).toEqual([]);
    expect(plan.unassignedUserIds).toEqual([]);
  });

  it('memprioritaskan yang belum pernah jaga, lalu yang jaga terakhirnya paling lama', () => {
    const plan = buildSchedulePlan({
      slots: [
        { date: '2026-12-01', needed: 2 },
        { date: '2026-12-02', needed: 2 },
      ],
      candidates: candidates(4, { u1: '2026-11-20', u2: '2026-10-05', u3: '2026-11-02', u4: null }),
      random: noShuffle,
    });

    expect(plan.days[0].userIds.sort()).toEqual(['u2', 'u4']);
    expect(plan.days[1].userIds.sort()).toEqual(['u1', 'u3']);
  });

  it('memprioritaskan petugas dengan jumlah jaga paling sedikit (pemerataan)', () => {
    const plan = buildSchedulePlan({
      slots: [{ date: '2026-12-01', needed: 2 }],
      candidates: candidates(4, { u1: '2026-01-05' }, { u1: 1, u2: 5, u3: 0, u4: 3 }),
      random: noShuffle,
    });

    expect(plan.days[0].userIds.sort()).toEqual(['u1', 'u3']);
  });

  it('melaporkan tanggal yang tidak terisi bila petugas kurang', () => {
    const plan = buildSchedulePlan({
      slots: [
        { date: '2026-12-01', needed: 2 },
        { date: '2026-12-02', needed: 2 },
        { date: '2026-12-03', needed: 2 },
      ],
      candidates: candidates(5),
      random: noShuffle,
    });

    expect(plan.days.map((day) => day.date)).toEqual(['2026-12-01', '2026-12-02']);
    expect(plan.unfilledDates).toEqual(['2026-12-03']);
    expect(plan.unassignedUserIds).toHaveLength(1);
  });

  it('menyisakan petugas yang tidak kebagian bila hari lebih sedikit', () => {
    const plan = buildSchedulePlan({
      slots: [{ date: '2026-12-01', needed: 2 }],
      candidates: candidates(5),
      random: noShuffle,
    });

    expect(plan.days).toHaveLength(1);
    expect(plan.unassignedUserIds).toHaveLength(3);
  });

  it('mendukung tanggal yang hanya butuh 1 petugas', () => {
    const plan = buildSchedulePlan({
      slots: [
        { date: '2026-12-02', needed: 1 },
        { date: '2026-12-01', needed: 2 },
      ],
      candidates: candidates(3),
      random: noShuffle,
    });

    expect(plan.days.map((day) => [day.date, day.userIds.length])).toEqual([
      ['2026-12-01', 2],
      ['2026-12-02', 1],
    ]);
  });

  it('tanpa petugas: semua tanggal tidak terisi', () => {
    const plan = buildSchedulePlan({
      slots: [{ date: '2026-12-01', needed: 2 }],
      candidates: [],
    });

    expect(plan.days).toEqual([]);
    expect(plan.unfilledDates).toEqual(['2026-12-01']);
  });
});