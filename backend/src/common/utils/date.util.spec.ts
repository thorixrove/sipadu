import {
  currentPeriod,
  datesInPeriod,
  fromDbDate,
  isValidDateString,
  isWeekend,
  periodRange,
  todayWit,
  toDbDate,
} from './date.util';

describe('date.util', () => {
  it('datesInPeriod menghitung jumlah hari, termasuk tahun kabisat', () => {
    expect(datesInPeriod('2026-12')).toHaveLength(31);
    expect(datesInPeriod('2026-02')).toHaveLength(28);
    expect(datesInPeriod('2028-02')).toHaveLength(29);
    expect(datesInPeriod('2026-12')[0]).toBe('2026-12-01');
  });

  it('isValidDateString menolak tanggal yang tidak ada', () => {
    expect(isValidDateString('2026-12-31')).toBe(true);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('26-12-01')).toBe(false);
  });

  it('isWeekend mengenali Sabtu dan Minggu', () => {
    expect(isWeekend('2026-12-05')).toBe(true); // Sabtu
    expect(isWeekend('2026-12-06')).toBe(true); // Minggu
    expect(isWeekend('2026-12-07')).toBe(false); // Senin
  });

  it('todayWit memakai zona UTC+9 (pergantian hari lebih awal)', () => {
    expect(todayWit(new Date('2026-12-31T16:00:00.000Z'))).toBe('2027-01-01');
    expect(todayWit(new Date('2026-12-31T14:59:00.000Z'))).toBe('2026-12-31');
    expect(currentPeriod(new Date('2026-12-31T16:00:00.000Z'))).toBe('2027-01');
  });

  it('toDbDate dan fromDbDate saling berbalik', () => {
    expect(fromDbDate(toDbDate('2026-12-07'))).toBe('2026-12-07');
  });

  it('periodRange memberi tanggal awal dan akhir bulan', () => {
    const { start, end } = periodRange('2026-12');
    expect(fromDbDate(start)).toBe('2026-12-01');
    expect(fromDbDate(end)).toBe('2026-12-31');
  });
});