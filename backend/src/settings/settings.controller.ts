import { Body, Controller, Delete, Get, NotFoundException, Param, Patch } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { isTemplateKey, type TemplateKey } from '../notifications/message-template-defaults';
import { SaveTemplateDto } from './dto/save-template.dto';
import { SaveTimingDto } from './dto/save-timing.dto';
import { SettingsService } from './settings.service';

function parseKey(key: string): TemplateKey {
    if (!isTemplateKey(key)) throw new NotFoundException('Template tidak ditemukan.');
    return key;
}

// Semua endpoint di sini khusus admin.
@Roles(Role.ADMIN)
@Controller('settings')
export class SettingsController {
    constructor(private readonly settings: SettingsService) { }

    @Get('templates')
    listTemplates() {
        return this.settings.listTemplates();
    }

    @Patch('templates/:key')
    saveTemplate(@Param('key') key: string, @Body() dto: SaveTemplateDto) {
        return this.settings.saveTemplate(parseKey(key), dto.body);
    }

    // Mengembalikan template ke isi bawaan.
    @Delete('templates/:key')
    resetTemplate(@Param('key') key: string) {
        return this.settings.resetTemplate(parseKey(key));
    }

    @Get('timing')
    getTiming() {
        return this.settings.getTiming();
    }

    @Patch('timing')
    saveTiming(@Body() dto: SaveTimingDto) {
        return this.settings.saveTiming(dto);
    }
}