import { BadRequestException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DEADLINE_AFTER_START_MINUTES, REPLACEMENT_CONFIRM_MINUTES } from '../attendances/attendance.constants';
import { configureWindow } from '../attendances/utils/attendance-window';
import {
    TEMPLATE_DEFINITIONS,
    TEMPLATE_KEYS,
    validateTemplate,
    type TemplateKey,
    type TemplateVariable,
} from '../notifications/message-template-defaults';
import { PrismaService } from '../prisma/prisma.service';
import { SaveTimingDto } from './dto/save-timing.dto';
import {
    KEY_CONFIRM_DEADLINE,
    KEY_REPLACEMENT_CONFIRM,
    SETTINGS_CACHE_TTL_MS,
    templateStorageKey,
} from './settings.constants';

export interface TimingSettings {
    confirmDeadlineMinutes: number;
    replacementConfirmMinutes: number;
}

export interface TemplateInfo {
    key: TemplateKey;
    label: string;
    description: string;
    body: string;
    defaultBody: string;
    // true bila isinya sudah diubah admin dari bawaan.
    customized: boolean;
    variables: TemplateVariable[];
    required: string[];
}

function toMinutes(raw: string | undefined, fallback: number): number {
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

// Pengaturan yang bisa diubah admin: template pesan dan waktu konfirmasi/plotting.
// Nilai disimpan di tabel app_settings; yang tidak ada memakai nilai bawaan di kode.
@Injectable()
export class SettingsService implements OnModuleInit {
    private readonly logger = new Logger(SettingsService.name);
    private cache: { loadedAt: number; values: Map<string, string> } | null = null;

    constructor(private readonly prisma: PrismaService) { }

    async onModuleInit(): Promise<void> {
        try {
            await this.load(true);
        } catch (error) {
            // Tabel belum ada (migrasi belum dijalankan) tidak boleh mematikan aplikasi; pakai nilai bawaan.
            this.logger.error('Gagal memuat pengaturan; memakai nilai bawaan.', error as Error);
        }
    }

    // ----- Waktu konfirmasi -----

    async getTiming(): Promise<TimingSettings> {
        const values = await this.load();
        return {
            confirmDeadlineMinutes: toMinutes(values.get(KEY_CONFIRM_DEADLINE), DEADLINE_AFTER_START_MINUTES),
            replacementConfirmMinutes: toMinutes(
                values.get(KEY_REPLACEMENT_CONFIRM),
                REPLACEMENT_CONFIRM_MINUTES,
            ),
        };
    }

    async saveTiming(dto: SaveTimingDto): Promise<TimingSettings> {
        const entries: [string, number][] = [
            [KEY_CONFIRM_DEADLINE, dto.confirmDeadlineMinutes],
            [KEY_REPLACEMENT_CONFIRM, dto.replacementConfirmMinutes],
        ];
        await this.prisma.$transaction(
            entries.map(([key, value]) =>
                this.prisma.appSetting.upsert({
                    where: { key },
                    create: { key, value: String(value) },
                    update: { value: String(value) },
                }),
            ),
        );
        await this.load(true);
        return this.getTiming();
    }

    // ----- Template pesan -----

    async getTemplate(key: TemplateKey): Promise<string> {
        const values = await this.load();
        return values.get(templateStorageKey(key)) ?? TEMPLATE_DEFINITIONS[key].body;
    }

    async getTemplates(): Promise<Record<TemplateKey, string>> {
        const values = await this.load();
        return Object.fromEntries(
            TEMPLATE_KEYS.map((key) => [
                key,
                values.get(templateStorageKey(key)) ?? TEMPLATE_DEFINITIONS[key].body,
            ]),
        ) as Record<TemplateKey, string>;
    }

    async listTemplates(): Promise<TemplateInfo[]> {
        const values = await this.load();
        return TEMPLATE_KEYS.map((key) => this.toInfo(key, values.get(templateStorageKey(key))));
    }

    async saveTemplate(key: TemplateKey, rawBody: string): Promise<TemplateInfo> {
        const body = rawBody.replace(/\r\n/g, '\n');
        const problem = validateTemplate(key, body);
        if (problem) throw new BadRequestException(problem);

        const storageKey = templateStorageKey(key);
        if (body.trim() === TEMPLATE_DEFINITIONS[key].body.trim()) {
            // Sama dengan bawaan: hapus penggantian agar ikut bila bawaan diperbarui.
            await this.prisma.appSetting.deleteMany({ where: { key: storageKey } });
        } else {
            await this.prisma.appSetting.upsert({
                where: { key: storageKey },
                create: { key: storageKey, value: body },
                update: { value: body },
            });
        }
        const values = await this.load(true);
        return this.toInfo(key, values.get(storageKey));
    }

    async resetTemplate(key: TemplateKey): Promise<TemplateInfo> {
        await this.prisma.appSetting.deleteMany({ where: { key: templateStorageKey(key) } });
        await this.load(true);
        return this.toInfo(key, undefined);
    }

    private toInfo(key: TemplateKey, custom: string | undefined): TemplateInfo {
        const definition = TEMPLATE_DEFINITIONS[key];
        return {
            key,
            label: definition.label,
            description: definition.description,
            body: custom ?? definition.body,
            defaultBody: definition.body,
            customized: custom !== undefined,
            variables: definition.variables,
            required: definition.required,
        };
    }

    // ----- Penyimpanan -----

    private async load(force = false): Promise<Map<string, string>> {
        const fresh = this.cache && Date.now() - this.cache.loadedAt < SETTINGS_CACHE_TTL_MS;
        if (!force && fresh && this.cache) return this.cache.values;

        const rows = await this.prisma.appSetting.findMany();
        const values = new Map(rows.map((row) => [row.key, row.value]));
        this.cache = { loadedAt: Date.now(), values };

        // Batas konfirmasi dipakai fungsi waktu yang sinkron, jadi disetel di sini setiap pengaturan dimuat.
        configureWindow({
            deadlineAfterStartMinutes: toMinutes(
                values.get(KEY_CONFIRM_DEADLINE),
                DEADLINE_AFTER_START_MINUTES,
            ),
        });
        return values;
    }
}