import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/roles';
import { CreateLeaveDto, DecideLeaveDto, LeaveQueryDto } from './dto/leave.dto';
import { LeaveService } from './leave.service';

@Controller('leave/requests')
export class LeaveController {
  constructor(private readonly leave: LeaveService) {}

  @Post()
  create(@CurrentUser() actor: AuthUser, @Body() dto: CreateLeaveDto) {
    return this.leave.create(actor, dto);
  }

  @Get()
  @Roles('admin', 'hr', 'manager')
  list(@Query() query: LeaveQueryDto) {
    return this.leave.list(query);
  }

  @Patch(':id/decision')
  @Roles('admin', 'hr', 'manager')
  decide(@Param('id') id: string, @Body() dto: DecideLeaveDto) {
    return this.leave.decide(id, dto);
  }
}
