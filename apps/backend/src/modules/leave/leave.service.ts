import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { assertSelfOrPrivileged } from '../../common/access';
import { parseCursor } from '../../common/cursor';
import { dayCount, eachDate, isWorkday, MAX_PERIOD_DAYS } from '../../common/dates';
import type { Page } from '../../common/page';
import type { AuthUser } from '../../common/roles';
import { EmployeesService } from '../employees/employees.service';
import type { CreateLeaveDto, DecideLeaveDto, LeaveQueryDto } from './dto/leave.dto';
import type { LeaveDays, LeaveRecord } from './leave.record';
import { isPaidLeave } from './leave-type';
import { LeaveRepository } from './leave.repository';

@Injectable()
export class LeaveService {
  constructor(
    private readonly repository: LeaveRepository,
    private readonly employees: EmployeesService,
  ) {}

  async create(actor: AuthUser, dto: CreateLeaveDto): Promise<LeaveRecord> {
    assertSelfOrPrivileged(actor, dto.employeeId);
    this.assertRange(dto.startDate, dto.endDate);
    await this.employees.requireActive(dto.employeeId);
    const overlap = await this.repository.findOverlap(dto.employeeId, dto.startDate, dto.endDate);
    if (overlap) throw new ConflictException('Leave overlaps an existing request');
    return this.repository.create({
      employeeId: dto.employeeId,
      type: dto.type,
      startDate: dto.startDate,
      endDate: dto.endDate,
      status: 'pending',
      paid: isPaidLeave(dto.type),
    });
  }

  async decide(id: string, dto: DecideLeaveDto): Promise<LeaveRecord> {
    const current = await this.repository.findById(id);
    if (!current) throw new NotFoundException('Leave request not found');
    if (current.status !== 'pending') {
      throw new BadRequestException('Leave request is already decided');
    }
    const updated = await this.repository.decide(id, dto.status);
    if (!updated) throw new BadRequestException('Leave request is already decided');
    return updated;
  }

  list(query: LeaveQueryDto): Promise<Page<LeaveRecord>> {
    return this.repository.list({
      limit: query.limit,
      cursor: parseCursor(query.cursor),
      employeeId: query.employeeId,
      status: query.status,
    });
  }

  async countMany(
    employeeIds: string[],
    from: string,
    to: string,
    workDaysByEmployee: Map<string, readonly number[]>,
  ): Promise<Map<string, LeaveDays>> {
    const requests = await this.repository.findApprovedForEmployees(employeeIds, from, to);
    const byEmployee = new Map<string, LeaveRecord[]>();
    for (const request of requests) {
      const group = byEmployee.get(request.employeeId) ?? [];
      group.push(request);
      byEmployee.set(request.employeeId, group);
    }

    const counts = new Map<string, LeaveDays>();
    for (const employeeId of employeeIds) {
      const workDays = workDaysByEmployee.get(employeeId) ?? [];
      const paid = new Set<string>();
      const unpaid = new Set<string>();
      for (const request of byEmployee.get(employeeId) ?? []) {
        const start = request.startDate > from ? request.startDate : from;
        const end = request.endDate < to ? request.endDate : to;
        const target = request.paid ? paid : unpaid;
        for (const date of eachDate(start, end)) {
          if (isWorkday(date, workDays)) target.add(date);
        }
      }
      for (const date of paid) unpaid.delete(date);
      counts.set(employeeId, { paidDays: paid.size, unpaidDays: unpaid.size });
    }
    return counts;
  }

  private assertRange(from: string, to: string): void {
    if (to < from) throw new BadRequestException('End date is before the start date');
    if (dayCount(from, to) > MAX_PERIOD_DAYS) {
      throw new BadRequestException(`Range cannot exceed ${MAX_PERIOD_DAYS} days`);
    }
  }
}
