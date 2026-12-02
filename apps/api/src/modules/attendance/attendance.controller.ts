import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthUser } from '../../common/roles';
import { AttendanceService } from './attendance.service';
import { AdjustAttendanceDto, AttendanceQueryDto, ClockDto } from './dto/attendance.dto';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Post('clock')
  clock(@CurrentUser() actor: AuthUser, @Body() dto: ClockDto) {
    return this.attendance.clock(actor, dto);
  }

  @Post('adjustments')
  @Roles('admin', 'hr')
  adjust(@Body() dto: AdjustAttendanceDto) {
    return this.attendance.adjust(dto);
  }

  @Get()
  @Roles('admin', 'hr', 'manager')
  list(@Query() query: AttendanceQueryDto) {
    return this.attendance.list(query);
  }
}
