import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { parseCursor } from '../../common/cursor';
import { isDuplicateKey } from '../../common/mongo';
import type { Page } from '../../common/page';
import type { CreateDepartmentDto, CreatePositionDto, CreateScheduleDto } from './dto/organization.dto';
import type { DepartmentRecord, PositionRecord, ScheduleRecord } from './organization.records';
import { OrganizationRepository } from './organization.repository';

@Injectable()
export class OrganizationService {
  constructor(private readonly repository: OrganizationRepository) {}

  async createDepartment(dto: CreateDepartmentDto): Promise<DepartmentRecord> {
    try {
      return await this.repository.createDepartment({
        name: dto.name.trim(),
        code: dto.code.trim().toUpperCase(),
      });
    } catch (error) {
      if (isDuplicateKey(error)) throw new ConflictException('Department code already exists');
      throw error;
    }
  }

  listDepartments(limit: number, cursor?: string): Promise<Page<DepartmentRecord>> {
    return this.repository.listDepartments(limit, parseCursor(cursor));
  }

  async requireDepartment(id: string): Promise<DepartmentRecord> {
    const department = await this.repository.findDepartment(id);
    if (!department) throw new NotFoundException('Department not found');
    return department;
  }

  async createPosition(dto: CreatePositionDto): Promise<PositionRecord> {
    await this.requireDepartment(dto.departmentId);
    try {
      return await this.repository.createPosition({ name: dto.name.trim(), departmentId: dto.departmentId });
    } catch (error) {
      if (isDuplicateKey(error)) throw new ConflictException('Position already exists in this department');
      throw error;
    }
  }

  listPositions(limit: number, cursor?: string): Promise<Page<PositionRecord>> {
    return this.repository.listPositions(limit, parseCursor(cursor));
  }

  async requirePosition(id: string): Promise<PositionRecord> {
    const position = await this.repository.findPosition(id);
    if (!position) throw new NotFoundException('Position not found');
    return position;
  }

  async createSchedule(dto: CreateScheduleDto): Promise<ScheduleRecord> {
    return this.repository.createSchedule({
      name: dto.name.trim(),
      startTime: dto.startTime,
      endTime: dto.endTime,
      workDays: dto.workDays,
      graceMinutes: dto.graceMinutes,
    });
  }

  listSchedules(limit: number, cursor?: string): Promise<Page<ScheduleRecord>> {
    return this.repository.listSchedules(limit, parseCursor(cursor));
  }

  async requireSchedule(id: string): Promise<ScheduleRecord> {
    const schedule = await this.repository.findSchedule(id);
    if (!schedule) throw new NotFoundException('Schedule not found');
    return schedule;
  }

  async findSchedulesByIds(ids: string[]): Promise<Map<string, ScheduleRecord>> {
    const rows = await this.repository.findSchedulesByIds(ids);
    return new Map(rows.map((row) => [row.id, row]));
  }

  async assertAssignment(departmentId: string, positionId: string, scheduleId: string): Promise<void> {
    await this.requireDepartment(departmentId);
    const position = await this.requirePosition(positionId);
    if (position.departmentId !== departmentId) {
      throw new BadRequestException('Position is outside the selected department');
    }
    await this.requireSchedule(scheduleId);
  }
}
