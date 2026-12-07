import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { AddAssignmentDto } from './dto/add-assignment.dto';
import { GenerateScheduleDto } from './dto/generate-schedule.dto';
import { QuerySchedulesDto } from './dto/query-schedules.dto';
import { ReplaceAssignmentDto } from './dto/replace-assignment.dto';
import { ResetScheduleDto } from './dto/reset-schedule.dto';
import { ScheduleGeneratorService } from './schedule-generator.service';
import { SchedulesService } from './schedules.service';

// Semua endpoint di sini khusus admin.
@Roles(Role.ADMIN)
@Controller('schedules')
export class SchedulesController {
  constructor(
    private readonly schedules: SchedulesService,
    private readonly generator: ScheduleGeneratorService,
  ) {}

  @Get()
  list(@Query() query: QuerySchedulesDto) {
    return this.schedules.list(query);
  }

  @Post('generate')
  @HttpCode(200)
  generate(@Body() dto: GenerateScheduleDto) {
    return this.generator.generate(dto);
  }

  @Post('reset')
  @HttpCode(200)
  reset(@Body() dto: ResetScheduleDto) {
    return this.schedules.reset(dto);
  }

  @Post('assignments')
  add(@Body() dto: AddAssignmentDto) {
    return this.schedules.add(dto);
  }

  @Patch('assignments/:id')
  replace(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplaceAssignmentDto) {
    return this.schedules.replace(id, dto);
  }

  @Delete('assignments/:id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.schedules.remove(id);
  }
}