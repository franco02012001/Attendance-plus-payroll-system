import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PageQueryDto } from '../../common/dto/page-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateEmployeeDto, UpdateEmployeeDto } from './dto/employee.dto';
import { EmployeesService } from './employees.service';

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @Post()
  @Roles('admin', 'hr')
  create(@Body() dto: CreateEmployeeDto) {
    return this.employees.create(dto);
  }

  @Get()
  @Roles('admin', 'hr', 'manager')
  list(@Query() query: PageQueryDto) {
    return this.employees.list(query.limit, query.cursor);
  }

  @Get(':id')
  @Roles('admin', 'hr', 'manager')
  findOne(@Param('id') id: string) {
    return this.employees.require(id);
  }

  @Patch(':id')
  @Roles('admin', 'hr')
  update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.employees.update(id, dto);
  }
}
