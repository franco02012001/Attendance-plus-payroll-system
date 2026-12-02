import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { PageQueryDto } from '../../common/dto/page-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateDepartmentDto, CreatePositionDto, CreateScheduleDto } from './dto/organization.dto';
import { OrganizationService } from './organization.service';

@Controller('departments')
export class DepartmentsController {
  constructor(private readonly organization: OrganizationService) {}

  @Post()
  @Roles('admin', 'hr')
  create(@Body() dto: CreateDepartmentDto) {
    return this.organization.createDepartment(dto);
  }

  @Get()
  @Roles('admin', 'hr', 'manager')
  list(@Query() query: PageQueryDto) {
    return this.organization.listDepartments(query.limit, query.cursor);
  }
}

@Controller('positions')
export class PositionsController {
  constructor(private readonly organization: OrganizationService) {}

  @Post()
  @Roles('admin', 'hr')
  create(@Body() dto: CreatePositionDto) {
    return this.organization.createPosition(dto);
  }

  @Get()
  @Roles('admin', 'hr', 'manager')
  list(@Query() query: PageQueryDto) {
    return this.organization.listPositions(query.limit, query.cursor);
  }
}

@Controller('schedules')
export class SchedulesController {
  constructor(private readonly organization: OrganizationService) {}

  @Post()
  @Roles('admin', 'hr')
  create(@Body() dto: CreateScheduleDto) {
    return this.organization.createSchedule(dto);
  }

  @Get()
  @Roles('admin', 'hr', 'manager')
  list(@Query() query: PageQueryDto) {
    return this.organization.listSchedules(query.limit, query.cursor);
  }
}
