import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersImportService } from './users-import.service';
import { UsersService } from './users.service';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
import { FilterUsersDto } from './dto/filter-users.dto';
import { UsersExportService } from './users-export.service';
import { ID_PATTERN } from '../common/utils/id.util';

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Semua endpoint di sini khusus admin.
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly importer: UsersImportService,
    private readonly exporter: UsersExportService,
  ) { }

  // Route "import/..." harus berada di atas ":id" agar tidak dianggap sebagai id.
  @Get('import/template')
  async downloadTemplate(@Res() res: Response): Promise<void> {
    const buffer = await this.importer.buildTemplate();
    res.set({
      'Content-Type': XLSX_MIME,
      'Content-Disposition': 'attachment; filename="template-petugas.xlsx"',
    });
    res.send(buffer);
  }

  @Post('import')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }))
  importExcel(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('categoryId') categoryId: string | undefined,
  ) {
    if (!categoryId || !ID_PATTERN.test(categoryId)) {
      throw new BadRequestException('Kategori wajib dipilih.');
    }
    if (!file) {
      throw new BadRequestException('File Excel (.xlsx) wajib dikirim pada field "file".');
    }
    if (!file.originalname.toLowerCase().endsWith('.xlsx')) {
      throw new BadRequestException('Format file harus .xlsx.');
    }
    return this.importer.importFromBuffer(file.buffer, categoryId);
  }

  // Dikirim sebagai file (bukan JSON), jadi memakai @Res(). Harus di atas ":id".
  @Get('export')
  async exportExcel(@Query() query: FilterUsersDto, @Res() res: Response): Promise<void> {
    const rows = await this.users.findAllForExport(query);
    const buffer = await this.exporter.build(rows);
    res.set({
      'Content-Type': XLSX_MIME,
      'Content-Disposition': 'attachment; filename="daftar-petugas.xlsx"',
    });
    res.send(buffer);
  }

  @Get()
  findAll(@Query() query: QueryUsersDto) {
    return this.users.findAll(query);
  }

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: string) {
    return this.users.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIdPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }

  @Post(':id/reset-password')
  @HttpCode(200)
  resetPassword(@Param('id', ParseIdPipe) id: string) {
    return this.users.resetPassword(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseIdPipe) id: string) {
    return this.users.remove(id);
  }
}