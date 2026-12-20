import { BadRequestException, Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { hash } from 'bcryptjs';
import ExcelJS from 'exceljs';
import { BCRYPT_ROUNDS } from '../common/constants/security.constant';
import { generatePassword } from '../common/utils/password.util';
import { normalizePhone } from '../common/utils/phone.util';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

const MAX_ROWS = 200;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ImportRow {
  row: number;
  name: string;
  phone: string;
  email: string;
}

export interface ImportedAccount {
  name: string;
  username: string;
  phone: string;
  initialPassword: string;
}

export interface ImportResult {
  totalRows: number;
  created: number;
  failed: { row: number; reason: string }[];
  accounts: ImportedAccount[];
  // DIPROSES = password sedang dikirim ke WhatsApp di latar belakang.
  whatsapp: 'DIPROSES' | 'TIDAK_ADA';
}

@Injectable()
export class UsersImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) { }

  async buildTemplate(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Petugas');
    sheet.columns = [
      { header: 'Nama', key: 'name', width: 32 },
      { header: 'Nomor HP', key: 'phone', width: 20 },
      { header: 'Email', key: 'email', width: 32 },
    ];
    sheet.getRow(1).font = { bold: true };
    // Kolom Nomor HP berformat teks agar angka 0 di depan tidak hilang.
    sheet.getColumn('phone').numFmt = '@';
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  async importFromBuffer(buffer: Buffer, categoryId: string): Promise<ImportResult> {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new BadRequestException('Kategori tidak ditemukan.');
    }

    const rows = await this.readRows(buffer);
    const failed: ImportResult['failed'] = [];

    // 1. Validasi tiap baris dan deteksi duplikat di dalam file.
    const valid: { row: number; name: string; phone: string; email: string }[] = [];
    const seenPhones = new Set<string>();
    const seenEmails = new Set<string>();

    for (const item of rows) {
      const phone = normalizePhone(item.phone);
      const email = item.email.toLowerCase();

      const reason = this.validateRow(item, phone, email, seenPhones, seenEmails);
      if (reason || !phone) {
        failed.push({ row: item.row, reason: reason ?? 'Data tidak valid.' });
        continue;
      }
      seenPhones.add(phone);
      seenEmails.add(email);
      valid.push({ row: item.row, name: item.name, phone, email });
    }


    // 2. Buang baris yang nomor HP / email-nya (username) sudah ada di database.
    const existing = await this.prisma.user.findMany({
      where: {
        OR: [
          { phone: { in: valid.map((v) => v.phone) } },
          { username: { in: valid.map((v) => v.email) } },
        ],
      },
      select: { phone: true, username: true },
    });
    const takenPhones = new Set(existing.map((u) => u.phone));
    const takenEmails = new Set(existing.map((u) => u.username));

    const accounts: ImportedAccount[] = [];
    const data: {
      name: string;
      phone: string;
      username: string;
      passwordHash: string;
      role: Role;
      categoryId: string;
    }[] = [];

    for (const item of valid) {
      if (takenPhones.has(item.phone)) {
        failed.push({ row: item.row, reason: 'Nomor HP sudah terdaftar.' });
        continue;
      }
      if (takenEmails.has(item.email)) {
        failed.push({ row: item.row, reason: 'Email sudah terdaftar.' });
        continue;
      }

      const initialPassword = generatePassword();
      const username = item.email;
      data.push({
        name: item.name,
        phone: item.phone,
        username,
        passwordHash: await hash(initialPassword, BCRYPT_ROUNDS),
        role: Role.PETUGAS,
        categoryId
      });
      accounts.push({ name: item.name, username, phone: item.phone, initialPassword });
    }

    // 3. Simpan sekaligus.
    if (data.length > 0) {
      await this.prisma.user.createMany({ data, skipDuplicates: true });
      await this.sendPasswordsInBackground(accounts)
    }

    failed.sort((a, b) => a.row - b.row);
    return {
      totalRows: rows.length,
      created: data.length,
      failed,
      accounts,
      whatsapp: data.length > 0 ? 'DIPROSES' : 'TIDAK_ADA'
    };
  }

  // Pengiriman berjeda dan tidak ditunggu, agar impor ratusan petugas tidak membuat permintaan menggantung.
  private async sendPasswordsInBackground(accounts: ImportedAccount[]): Promise<void> {
    const users = await this.prisma.user.findMany({
      where: { phone: { in: accounts.map((account) => account.phone) } },
      select: { id: true, phone: true }
    })
    const idByPhone = new Map(users.map((user) => [user.phone, user.id]))

    void this.notifications.sendInitialPasswords(
      accounts.map((account) => ({
        userId: idByPhone.get(account.phone) ?? null,
        name: account.name,
        username: account.username,
        phone: account.phone,
        password: account.initialPassword,
      })),
    );
  }

  private validateRow(
    item: ImportRow,
    phone: string | null,
    email: string,
    seenPhones: Set<string>,
    seenEmails: Set<string>,
  ): string | null {
    if (!item.name) return 'Nama kosong.';
    if (item.name.length > 100) return 'Nama terlalu panjang (maksimal 100 karakter).';
    if (!phone) return 'Nomor HP tidak valid.';
    if (seenPhones.has(phone)) return 'Nomor HP ganda di dalam file.';
    if (!email) return 'Email kosong.';
    if (!EMAIL_PATTERN.test(email)) return 'Format email tidak valid.';
    if (email.length > 100) return 'Email terlalu panjang (maksimal 100 karakter).';
    if (seenEmails.has(email)) return 'Email ganda di dalam file.';
    return null;
  }

  private async readRows(buffer: Buffer): Promise<ImportRow[]> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
    } catch {
      throw new BadRequestException('File Excel tidak bisa dibaca. Gunakan format .xlsx.');
    }

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new BadRequestException('File Excel tidak memiliki sheet.');
    }

    const columns: Partial<Record<'nama' | 'nomor hp' | 'email', number>> = {};
    sheet.getRow(1).eachCell((cell, colNumber) => {
      const key = cell.text.trim().toLowerCase();
      if (key === 'nama' || key === 'nomor hp' || key === 'email') {
        columns[key] = colNumber;
      }
    });
    if (!columns['nama'] || !columns['nomor hp'] || !columns['email']) {
      throw new BadRequestException('Baris pertama harus berisi header: Nama, Nomor HP, Email.');
    }

    const rows: ImportRow[] = [];
    for (let r = 2; r <= sheet.rowCount; r += 1) {
      const row = sheet.getRow(r);
      const item: ImportRow = {
        row: r,
        name: row.getCell(columns['nama']).text.trim(),
        phone: row.getCell(columns['nomor hp']).text.trim(),
        email: row.getCell(columns['email']).text.trim(),
      };
      if (item.name || item.phone || item.email) rows.push(item);
    }

    if (rows.length === 0) {
      throw new BadRequestException('File Excel tidak berisi data petugas.');
    }
    if (rows.length > MAX_ROWS) {
      throw new BadRequestException(`Maksimal ${MAX_ROWS} petugas per impor.`);
    }
    return rows;
  }
}