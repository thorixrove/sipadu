import { BadRequestException } from '@nestjs/common';
import { getWindow, resetWindowConfig } from '../attendances/utils/attendance-window';
import { TEMPLATE_DEFINITIONS } from '../notifications/message-template-defaults';
import { SettingsService } from './settings.service';

function setup(rows: { key: string; value: string }[] = []) {
    const prisma = {
        appSetting: {
            findMany: jest.fn().mockImplementation(async () => rows),
            upsert: jest.fn().mockImplementation(async (args: { create: { key: string; value: string } }) => {
                const index = rows.findIndex((row) => row.key === args.create.key);
                if (index >= 0) rows[index] = args.create;
                else rows.push(args.create);
                return args.create;
            }),
            deleteMany: jest.fn().mockImplementation(async (args: { where: { key: string } }) => {
                const index = rows.findIndex((row) => row.key === args.where.key);
                if (index >= 0) rows.splice(index, 1);
                return { count: index >= 0 ? 1 : 0 };
            }),
        },
        $transaction: jest.fn().mockImplementation((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    return { service: new SettingsService(prisma as never), prisma, rows };
}

afterEach(() => resetWindowConfig());

describe('SettingsService - template', () => {
    it('memakai isi bawaan bila belum diubah dan isi admin bila sudah', async () => {
        const { service } = setup([{ key: 'template.GRUP', value: 'Jaga {daftar_petugas}' }]);

        expect(await service.getTemplate('PASSWORD_AWAL')).toBe(TEMPLATE_DEFINITIONS.PASSWORD_AWAL.body);
        expect(await service.getTemplate('GRUP')).toBe('Jaga {daftar_petugas}');

        const list = await service.listTemplates();
        expect(list).toHaveLength(9);
        expect(list.find((item) => item.key === 'GRUP')).toMatchObject({ customized: true });
        expect(list.find((item) => item.key === 'IZIN_ADMIN')).toMatchObject({ customized: false });
    });

    it('menyimpan template valid dan langsung dipakai', async () => {
        const { service, prisma } = setup();

        const saved = await service.saveTemplate('GRUP', 'Jaga {kategori}:\r\n{daftar_petugas}');

        expect(prisma.appSetting.upsert).toHaveBeenCalledTimes(1);
        expect(saved.customized).toBe(true);
        expect(await service.getTemplate('GRUP')).toBe('Jaga {kategori}:\n{daftar_petugas}');
    });

    it('menolak template tidak valid dan tidak menyimpan apa pun', async () => {
        const { service, prisma } = setup();

        await expect(service.saveTemplate('PASSWORD_AWAL', 'Halo {nama}')).rejects.toBeInstanceOf(
            BadRequestException,
        );
        await expect(service.saveTemplate('GRUP', '{daftar_petugas} {salah}')).rejects.toThrow('tidak dikenal');
        expect(prisma.appSetting.upsert).not.toHaveBeenCalled();
    });

    it('template yang sama dengan bawaan tidak disimpan sebagai penggantian', async () => {
        const { service, prisma, rows } = setup([{ key: 'template.GRUP', value: 'Jaga {daftar_petugas}' }]);

        const saved = await service.saveTemplate('GRUP', TEMPLATE_DEFINITIONS.GRUP.body);

        expect(prisma.appSetting.upsert).not.toHaveBeenCalled();
        expect(rows).toHaveLength(0);
        expect(saved.customized).toBe(false);
    });

    it('mengembalikan template ke bawaan', async () => {
        const { service } = setup([{ key: 'template.GRUP', value: 'Jaga {daftar_petugas}' }]);

        const reset = await service.resetTemplate('GRUP');

        expect(reset.customized).toBe(false);
        expect(await service.getTemplate('GRUP')).toBe(TEMPLATE_DEFINITIONS.GRUP.body);
    });
});

describe('SettingsService - waktu konfirmasi', () => {
    it('bawaan 180 menit dan 60 menit', async () => {
        const { service } = setup();
        expect(await service.getTiming()).toEqual({
            confirmDeadlineMinutes: 180,
            replacementConfirmMinutes: 60,
        });
    });

    it('menyimpan pengaturan dan batas konfirmasi pada jadwal ikut berubah', async () => {
        const { service } = setup();

        const saved = await service.saveTiming({
            confirmDeadlineMinutes: 120,
            replacementConfirmMinutes: 30,
        });

        expect(saved).toEqual({ confirmDeadlineMinutes: 120, replacementConfirmMinutes: 30 });
        // Jam masuk 08.00 WIT -> batas 10.00 WIT = 01.00 UTC.
        expect(getWindow('2026-12-07', '08:00').deadlineAt.toISOString()).toBe('2026-12-07T01:00:00.000Z');
    });

    it('nilai tersimpan yang rusak diabaikan dan memakai bawaan', async () => {
        const { service } = setup([{ key: 'confirm_deadline_minutes', value: 'abc' }]);
        expect((await service.getTiming()).confirmDeadlineMinutes).toBe(180);
    });
});