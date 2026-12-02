import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { PageQueryDto } from '../../common/dto/page-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreatePayPeriodDto, PayslipQueryDto, RunPayrollDto } from './dto/payroll.dto';
import { PayrollService } from './payroll.service';

@Controller('payroll')
export class PayrollController {
  constructor(private readonly payroll: PayrollService) {}

  @Post('periods')
  @Roles('admin', 'hr')
  createPeriod(@Body() dto: CreatePayPeriodDto) {
    return this.payroll.createPeriod(dto);
  }

  @Get('periods')
  @Roles('admin', 'hr', 'manager')
  listPeriods(@Query() query: PageQueryDto) {
    return this.payroll.listPeriods(query.limit, query.cursor);
  }

  @Post('runs')
  @Roles('admin', 'hr')
  run(@Body() dto: RunPayrollDto) {
    return this.payroll.run(dto.payPeriodId);
  }

  @Post('periods/:id/release')
  @Roles('admin')
  release(@Param('id') id: string) {
    return this.payroll.release(id);
  }

  @Get('payslips')
  @Roles('admin', 'hr', 'manager')
  payslips(@Query() query: PayslipQueryDto) {
    return this.payroll.listPayslips(query.payPeriodId);
  }
}
