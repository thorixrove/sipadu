import { Injectable } from '@nestjs/common';
import { AttendanceStatus } from '@prisma/client';
import ExcelJS from 'exceljs';
import { formatWitTime } from '../attendances/utils/attendance-window';
import { fromDbDate } from '../common/utils/date.util';
import { toUsername } from '../common/utils/phone.util';
import { PrismaService } from '../prisma/prisma.service';
import { ExportQueryDto } from './dto/export-query.dto';
import { RecapService } from './recap.service';

const STATUS_LABEL: Record<AttendanceStatus, string> = {
    HADIR: 'Hadir',
    IZIN: 'Izin',
    TIDAK_HADIR: 'Tidak Hadir',
    MENUNGGU: 'Belum Konfirmasi',
};

const HEADER_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0B4EA2' },
};

function styleHeader(row: ExcelJS.Row): void {
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    row.fill = HEADER_FILL;
    row.alignment = { vertical: 'middle', horizontal: 'center' };
}

@Injectable()
export class RecapExportService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly recap: RecapService,
    ) { }

    async build(query: ExportQueryDto): Promise<{ buffer: Buffer; filename: string }> {
        const range = this.recap.rangeFor(query);
        const { rows } = await this.recap.loadRows(range, query);
        const category = query.categoryId
            ? await this.prisma.category.findUnique({
                where: { id: query.categoryId },
                select: { name: true },
            })
            : null;

        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'SIPADU';
        workbook.created = new Date();

        // Lembar 1: rekap per petugas.
        const summary = workbook.addWorksheet('Rekap', { views: [{ state: 'frozen', ySplit: 3 }] });
        summary.addRow([`Rekap Jadwal Petugas - ${range.label}${category ? ` - ${category.name}` : ''}`]);
        summary.mergeCells('A1:I1');
        summary.getRow(1).font = { bold: true, size: 14 };
        summary.addRow([]);
        styleHeader(
            summary.addRow([
                'No',
                'Nama Petugas',
                'Kategori',
                'Nomor WA',
                'Total Jadwal',
                'Hadir',
                'Izin',
                'Tidak Hadir',
                'Belum Konfirmasi',
            ]),
        );
        rows.forEach((row, index) => {
            summary.addRow([
                index + 1,
                row.name,
                row.category ?? '-',
                toUsername(row.phone),
                row.total,
                row.hadir,
                row.izin,
                row.tidakHadir,
                row.menunggu,
            ]);
        });
        summary.columns = [
            { width: 6 },
            { width: 32 },
            { width: 18 },
            { width: 18 },
            { width: 14 },
            { width: 10 },
            { width: 10 },
            { width: 14 },
            { width: 12 },
        ];
        summary.autoFilter = 'A3:I3';

        // Lembar 2: rincian per tanggal, untuk pemeriksaan.
        const details = await this.prisma.scheduleAssignment.findMany({
            where: {
                period: { gte: range.from, lte: range.to },
                userId: { in: rows.map((row) => row.userId) },
            },
            orderBy: [{ schedule: { date: 'asc' } }, { user: { name: 'asc' } }],
            select: {
                status: true,
                izinReason: true,
                schedule: { select: { date: true } },
                user: { select: { name: true, phone: true, category: { select: { name: true } } } },
                attendance: { select: { checkedInAt: true } },
            },
        });

        const sheet = workbook.addWorksheet('Rincian', { views: [{ state: 'frozen', ySplit: 1 }] });
        styleHeader(
            sheet.addRow([
                'Tanggal',
                'Nama Petugas',
                'Kategori',
                'Nomor WA',
                'Status',
                'Jam Masuk (WIT)',
                'Keterangan Izin',
            ]),
        );
        for (const item of details) {
            sheet.addRow([
                fromDbDate(item.schedule.date),
                item.user.name,
                item.user.category?.name ?? '-',
                toUsername(item.user.phone),
                STATUS_LABEL[item.status],
                item.attendance ? formatWitTime(item.attendance.checkedInAt) : '',
                item.izinReason ?? '',
            ]);
        }
        sheet.columns = [
            { width: 14 },
            { width: 32 },
            { width: 18 },
            { width: 18 },
            { width: 14 },
            { width: 16 },
            { width: 44 },
        ];
        sheet.autoFilter = 'A1:G1';

        return {
            buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
            filename: `rekap-jadwal-${range.fileSlug}.xlsx`,
        };
    }
}