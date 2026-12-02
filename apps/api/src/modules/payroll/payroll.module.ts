import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AttendanceModule } from '../attendance/attendance.module';
import { EmployeesModule } from '../employees/employees.module';
import { LeaveModule } from '../leave/leave.module';
import { OrganizationModule } from '../organization/organization.module';
import { PayrollController } from './payroll.controller';
import { PayrollRepository } from './payroll.repository';
import { PayrollService } from './payroll.service';
import { PayPeriod, PayPeriodSchema } from './schemas/pay-period.schema';
import { Payslip, PayslipSchema } from './schemas/payslip.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PayPeriod.name, schema: PayPeriodSchema },
      { name: Payslip.name, schema: PayslipSchema },
    ]),
    EmployeesModule,
    OrganizationModule,
    AttendanceModule,
    LeaveModule,
  ],
  controllers: [PayrollController],
  providers: [PayrollService, PayrollRepository],
})
export class PayrollModule {}
