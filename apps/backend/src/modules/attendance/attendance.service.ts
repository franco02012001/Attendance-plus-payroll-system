import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { assertSelfOrPrivileged } from '../../common/access';
import { parseCursor } from '../../common/cursor';
import { countWorkdays, dayCount, MAX_PERIOD_DAYS, workDate } from '../../common/dates';
import type { Page } from '../../common/page';
import type { AuthUser } from '../../common/roles';
import { EmployeesService } from '../employees/employees.service';
import { OrganizationService } from '../organization/organization.service';
import { attendanceStatus, minutesBetween, onWorkday } from './attendance-time';
import type { AttendanceRecord, AttendanceSummary } from './attendance.record';
import { AttendanceRepository } from './attendance.repository';
import type { AdjustAttendanceDto, AttendanceQueryDto, ClockDto } from './dto/attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly repository: AttendanceRepository,
    private readonly employees: EmployeesService,
    private readonly organization: OrganizationService,
    private readonly config: ConfigService,
  ) {}

  async clock(actor: AuthUser, dto: ClockDto): Promise<AttendanceRecord> {
    assertSelfOrPrivileged(actor, dto.employeeId);
    const employee = await this.employees.requireActive(dto.employeeId);
    const schedule = await this.organization.requireSchedule(employee.scheduleId);
    const at = dto.at ? new Date(dto.at) : new Date();
    const date = workDate(at, this.timeZone());
    const existing = await this.repository.findByEmployeeAndDate(dto.employeeId, date);
    if (!existing) {
      return this.repository.create({
        employeeId: dto.employeeId,
        workDate: date,
        clockIn: at,
        minutesWorked: 0,
        status: attendanceStatus(at, schedule, this.timeZone()),
        source: 'clock',
      });
    }
    if (existing.clockOut) {
      throw new BadRequestException('Already clocked out for this work date');
    }
    const updated = await this.repository.setClockOut(existing.id, {
      clockOut: at,
      minutesWorked: minutesBetween(new Date(existing.clockIn), at),
      status: attendanceStatus(new Date(existing.clockIn), schedule, this.timeZone()),
    });
    if (!updated) throw new NotFoundException('Attendance log not found');
    return updated;
  }

  async adjust(dto: AdjustAttendanceDto): Promise<AttendanceRecord> {
    const clockIn = new Date(dto.clockIn);
    const clockOut = new Date(dto.clockOut);
    if (clockOut <= clockIn) {
      throw new BadRequestException('Clock-out must be after clock-in');
    }
    const employee = await this.employees.requireActive(dto.employeeId);
    const schedule = await this.organization.requireSchedule(employee.scheduleId);
    return this.repository.upsertDay({
      employeeId: dto.employeeId,
      workDate: dto.workDate,
      clockIn,
      clockOut,
      minutesWorked: minutesBetween(clockIn, clockOut),
      status: attendanceStatus(clockIn, schedule, this.timeZone()),
      source: 'adjustment',
      adjustmentReason: dto.reason.trim(),
    });
  }

  list(query: AttendanceQueryDto): Promise<Page<AttendanceRecord>> {
    this.assertRange(query.from, query.to);
    return this.repository.list({
      from: query.from,
      to: query.to,
      employeeId: query.employeeId,
      limit: query.limit,
      cursor: parseCursor(query.cursor),
    });
  }

  async summarizeMany(
    employeeIds: string[],
    from: string,
    to: string,
    workDaysByEmployee: Map<string, readonly number[]>,
  ): Promise<Map<string, AttendanceSummary>> {
    const logs = await this.repository.findInRange(employeeIds, from, to);
    const byEmployee = new Map<string, AttendanceRecord[]>();
    for (const log of logs) {
      const group = byEmployee.get(log.employeeId) ?? [];
      group.push(log);
      byEmployee.set(log.employeeId, group);
    }

    const summaries = new Map<string, AttendanceSummary>();
    for (const employeeId of employeeIds) {
      const workDays = workDaysByEmployee.get(employeeId) ?? [];
      const employeeLogs = byEmployee.get(employeeId) ?? [];
      const workdayLogs = employeeLogs.filter((log) => onWorkday(log.workDate, workDays));
      summaries.set(employeeId, {
        scheduledDays: countWorkdays(from, to, workDays),
        daysWithLog: new Set(workdayLogs.map((log) => log.workDate)).size,
        minutesWorked: employeeLogs.reduce((sum, log) => sum + log.minutesWorked, 0),
      });
    }
    return summaries;
  }

  private assertRange(from: string, to: string): void {
    if (to < from) throw new BadRequestException('End date is before the start date');
    if (dayCount(from, to) > MAX_PERIOD_DAYS) {
      throw new BadRequestException(`Range cannot exceed ${MAX_PERIOD_DAYS} days`);
    }
  }

  private timeZone(): string {
    const zone = this.config.get<string>('BUSINESS_TIME_ZONE');
    return zone?.trim() ? zone.trim() : 'UTC';
  }
}
