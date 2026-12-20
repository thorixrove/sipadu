import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { toUsername } from '../common/utils/phone.util';
import type { PublicUser } from './users.service';

const HEADER_FILL: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0B4EA2' },
};

// Membuat file Excel daftar petugas. Password tidak pernah ikut (hanya statusnya).
@Injectable()
export class UsersExportService {
    async build(rows: PublicUser[]): Promise<Buffer> {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'SIPADU';
        workbook.created = new Date();

        const sheet = workbook.addWorksheet('Petugas', { views: [{ state: 'frozen', ySplit: 1 }] });
        sheet.columns = [
            { header: 'No', key: 'no', width: 6 },
            { header: 'Nama Petugas', key: 'name', width: 32 },
            { header: 'Email', key: 'email', width: 34 },
            { header: 'Nomor HP', key: 'phone', width: 18 },
            { header: 'Kategori', key: 'category', width: 20 },
            { header: 'Status Akun', key: 'active', width: 14 },
            { header: 'Status Password', key: 'password', width: 18 },
        ];

        const header = sheet.getRow(1);
        header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        header.fill = HEADER_FILL;
        header.alignment = { vertical: 'middle', horizontal: 'center' };
        // Nomor HP berformat teks agar angka 0 di depan tidak hilang.
        sheet.getColumn('phone').numFmt = '@';

        rows.forEach((user, index) => {
            sheet.addRow({
                no: index + 1,
                name: user.name,
                email: user.username,
                phone: toUsername(user.phone),
                category: user.category?.name ?? '-',
                active: user.isActive ? 'Aktif' : 'Nonaktif',
                password: user.mustChangePassword ? 'Belum diganti' : 'Sudah diganti',
            });
        });

        return Buffer.from(await workbook.xlsx.writeBuffer());
    }
}