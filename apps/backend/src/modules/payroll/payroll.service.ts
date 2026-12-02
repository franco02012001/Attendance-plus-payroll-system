import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { parseCursor } from '../../common/cursor';
import { dayCount, MAX_PERIOD_DAYS } from '../../common/dates';
import { isDuplicateKey } from '../../common/mongo';
import type { Page } from '../../common/page';
import { AttendanceService } from '../attendance/attendance.service';
import { EmployeesService } from '../employees/employees.service';
import { LeaveService } from '../leave/leave.service';
import { OrganizationService } from '../organization/organization.service';
import type { CreatePayPeriodDto } from './dto/payroll.dto';
import { calculatePayslip } from './payroll.calculator';
import type { PayPeriodRecord, PayslipDraft, PayslipRecord } from './payroll.record';
import { PayrollRepository } from './payroll.repository';

@Injectable()
export class PayrollService {
  private readonly logger = new Logger(PayrollService.name);

  constructor(
    private readonly repository: PayrollRepository,
    private readonly employees: EmployeesService,
    private readonly organization: OrganizationService,
    private readonly attendance: AttendanceService,
    private readonly leave: LeaveService,
    private readonly config: ConfigService,
  ) {}

  async createPeriod(dto: CreatePayPeriodDto): Promise<PayPeriodRecord> {
    if (dto.endDate < dto.startDate) {
      throw new BadRequestException('End date is before the start date');
    }
    if (dayCount(dto.startDate, dto.endDate) > MAX_PERIOD_DAYS) {
      throw new BadRequestException(`Range cannot exceed ${MAX_PERIOD_DAYS} days`);
    }
    const overlap = await this.repository.findOverlap(dto.startDate, dto.endDate);
    if (overlap) throw new ConflictException('Pay period overlaps an existing period');
    try {
      return await this.repository.createPeriod(dto);
    } catch (error) {
      if (isDuplicateKey(error)) throw new ConflictException('Pay period already exists');
      throw error;
    }
  }

  listPeriods(limit: number, cursor?: string): Promise<Page<PayPeriodRecord>> {
    return this.repository.listPeriods(limit, parseCursor(cursor));
  }

  async run(payPeriodId: string): Promise<PayslipRecord[]> {
    const period = await this.repository.claim(payPeriodId);
    if (!period) throw new ConflictException('Pay period is not open');
    try {
      const drafts = await this.draftPayslips(period);
      const saved = await this.repository.savePayslips(period.id, drafts);
      await this.repository.markProcessed(period.id);
      return saved;
    } catch (error) {
      this.logger.error(`Payroll run failed for period ${period.id}`, error instanceof Error ? error.stack : String(error));
      await this.repository.release(period.id);
      throw error;
    }
  }

  async release(payPeriodId: string): Promise<PayPeriodRecord> {
    const period = await this.repository.release(payPeriodId);
    if (!period) throw new ConflictException('Only a processing period can be released');
    return period;
  }

  listPayslips(payPeriodId: string): Promise<PayslipRecord[]> {
    return this.repository.listPayslips(payPeriodId);
  }

  private async draftPayslips(period: PayPeriodRecord): Promise<PayslipDraft[]> {
    const employees = await this.employees.findActive();
    const scheduleIds = [...new Set(employees.map((employee) => employee.scheduleId))];
    const schedules = await this.organization.findSchedulesByIds(scheduleIds);
    const workDaysByEmployee = new Map<string, readonly number[]>();
    for (const employee of employees) {
      const schedule = schedules.get(employee.scheduleId);
      if (!schedule) throw new NotFoundException(`Schedule not found for employee ${employee.id}`);
      workDaysByEmployee.set(employee.id, schedule.workDays);
    }
    const employeeIds = employees.map((employee) => employee.id);
    const [attendance, leave] = await Promise.all([
      this.attendance.summarizeMany(employeeIds, period.startDate, period.endDate, workDaysByEmployee),
      this.leave.countMany(employeeIds, period.startDate, period.endDate, workDaysByEmployee),
    ]);
    const currency = this.currency();

    return employees.map((employee) => {
      const summary = attendance.get(employee.id) ?? { scheduledDays: 0, daysWithLog: 0, minutesWorked: 0 };
      const days = leave.get(employee.id) ?? { paidDays: 0, unpaidDays: 0 };
      const payableDays = Math.min(summary.scheduledDays, summary.daysWithLog + days.paidDays);
      const amounts = calculatePayslip({
        payBasis: employee.payBasis,
        baseRate: employee.baseRate,
        scheduledDays: summary.scheduledDays,
        payableDays,
        minutesWorked: summary.minutesWorked,
        deductions: [],
      });
      return {
        employeeId: employee.id,
        ...amounts,
        scheduledDays: summary.scheduledDays,
        payableDays,
        minutesWorked: summary.minutesWorked,
        currency,
      };
    });
  }

  private currency(): string {
    const code = this.config.get<string>('CURRENCY');
    return code?.trim() ? code.trim() : 'USD';
  }
}
