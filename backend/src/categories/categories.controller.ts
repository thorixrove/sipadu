import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe';
import { CategoriesService } from './categories.service';
import { CategoryDto } from './dto/category.dto';

// Semua endpoint di sini khusus admin.
@Roles(Role.ADMIN)
@Controller('categories')
export class CategoriesController {
    constructor(private readonly categories: CategoriesService) { }

    @Get()
    findAll() {
        return this.categories.findAll();
    }

    @Post()
    create(@Body() dto: CategoryDto) {
        return this.categories.create(dto);
    }

    @Patch(':id')
    update(@Param('id', ParseIdPipe) id: string, @Body() dto: CategoryDto) {
        return this.categories.update(id, dto);
    }

    @Delete(':id')
    remove(@Param('id', ParseIdPipe) id: string) {
        return this.categories.remove(id);
    }
}