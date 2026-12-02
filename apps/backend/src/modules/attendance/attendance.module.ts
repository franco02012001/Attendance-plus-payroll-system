import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EmployeesModule } from '../employees/employees.module';
import { OrganizationModule } from '../organization/organization.module';
import { AttendanceController } from './attendance.controller';
import { AttendanceRepository } from './attendance.repository';
import { AttendanceService } from './attendance.service';
import { AttendanceLog, AttendanceLogSchema } from './schemas/attendance-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AttendanceLog.name, schema: AttendanceLogSchema }]),
    EmployeesModule,
    OrganizationModule,
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService, AttendanceRepository],
  exports: [AttendanceService],
})
export class AttendanceModule {}
