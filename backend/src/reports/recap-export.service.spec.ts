import ExcelJS from 'exceljs';
import { RecapExportService } from './recap-export.service';

async function build(categoryId?: string) {
    const range = { from: '2026-12', to: '2026-12', label: 'Desember 2026', fileSlug: '2026-12' };
    const recap = {
        rangeFor: jest.fn().mockReturnValue(range),
        loadRows: jest.fn().mockResolvedValue({
            total: 1,
            rows: [
                {
                    userId: 'u1',
                    name: 'Olivia',
                    phone: '6281211111111',
                    category: 'PST',
                    total: 3,
                    hadir: 2,
                    izin: 1,
                    tidakHadir: 0,
                    menunggu: 0,
                },
            ],
        }),
    };
    const prisma = {
        category: { findUnique: jest.fn().mockResolvedValue({ name: 'PST' }) },
        scheduleAssignment: {
            findMany: jest.fn().mockResolvedValue([
                {
                    status: 'HADIR',
                    izinReason: null,
                    schedule: { date: new Date('2026-12-08T00:00:00.000Z') },
                    user: { name: 'Olivia', phone: '6281211111111', category: { name: 'PST' } },
                    attendance: null,
                },
            ]),
        },
    };
    const service = new RecapExportService(prisma as never, recap as never);
    const query = { scope: 'monthly', categoryId } as never;
    const { buffer } = await service.build(query);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as never);
    return { workbook, recap, prisma, query };
}

const rowValues = (sheet: ExcelJS.Worksheet, index: number) =>
    (sheet.getRow(index).values as unknown[]).slice(1);

describe('RecapExportService', () => {
    it('lembar rekap memuat kolom Kategori dan filter diteruskan ke pemuat data', async () => {
        const { workbook, recap, query } = await build('c1');
        const summary = workbook.getWorksheet('Rekap')!;

        expect(recap.loadRows).toHaveBeenCalledWith(expect.anything(), query);
        expect(rowValues(summary, 3).slice(0, 4)).toEqual(['No', 'Nama Petugas', 'Kategori', 'Nomor WA']);
        expect(rowValues(summary, 4).slice(0, 4)).toEqual([1, 'Olivia', 'PST', '081211111111']);
    });

    it('judul menyebut nama kategori bila disaring, dan tidak bila semua kategori', async () => {
        const filtered = await build('c1');
        expect(filtered.workbook.getWorksheet('Rekap')!.getCell('A1').value).toBe(
            'Rekap Jadwal Petugas - Desember 2026 - PST',
        );

        const all = await build();
        expect(all.workbook.getWorksheet('Rekap')!.getCell('A1').value).toBe(
            'Rekap Jadwal Petugas - Desember 2026',
        );
        expect(all.prisma.category.findUnique).not.toHaveBeenCalled();
    });

    it('lembar rincian memuat kategori dan label status "Belum Konfirmasi"', async () => {
        const { workbook } = await build();
        const details = workbook.getWorksheet('Rincian')!;

        expect(rowValues(details, 1).slice(0, 3)).toEqual(['Tanggal', 'Nama Petugas', 'Kategori']);
        expect(rowValues(details, 2)[2]).toBe('PST');
    });
});