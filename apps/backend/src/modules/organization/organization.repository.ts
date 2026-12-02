import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { pageResult, type Page } from '../../common/page';
import type { DepartmentRecord, PositionRecord, ScheduleRecord } from './organization.records';
import { Department } from './schemas/department.schema';
import { Position } from './schemas/position.schema';
import { Schedule } from './schemas/schedule.schema';

type DepartmentRow = Department & { _id: Types.ObjectId };
type PositionRow = Position & { _id: Types.ObjectId };
type ScheduleRow = Schedule & { _id: Types.ObjectId };

@Injectable()
export class OrganizationRepository {
  constructor(
    @InjectModel(Department.name) private readonly departments: Model<Department>,
    @InjectModel(Position.name) private readonly positions: Model<Position>,
    @InjectModel(Schedule.name) private readonly schedules: Model<Schedule>,
  ) {}

  async createDepartment(input: { name: string; code: string }): Promise<DepartmentRecord> {
    const created = await this.departments.create(input);
    return this.toDepartment(created);
  }

  async listDepartments(limit: number, cursor?: Types.ObjectId): Promise<Page<DepartmentRecord>> {
    const rows = await this.departments
      .find(cursor ? { _id: { $lt: cursor } } : {})
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean<DepartmentRow[]>()
      .exec();
    return pageResult(rows.map((row) => this.toDepartment(row)), limit);
  }

  async findDepartment(id: string): Promise<DepartmentRecord | null> {
    const row = await this.departments.findById(id).lean<DepartmentRow>().exec();
    return row ? this.toDepartment(row) : null;
  }

  async createPosition(input: { name: string; departmentId: string }): Promise<PositionRecord> {
    const created = await this.positions.create(input);
    return this.toPosition(created);
  }

  async listPositions(limit: number, cursor?: Types.ObjectId): Promise<Page<PositionRecord>> {
    const rows = await this.positions
      .find(cursor ? { _id: { $lt: cursor } } : {})
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean<PositionRow[]>()
      .exec();
    return pageResult(rows.map((row) => this.toPosition(row)), limit);
  }

  async findPosition(id: string): Promise<PositionRecord | null> {
    const row = await this.positions.findById(id).lean<PositionRow>().exec();
    return row ? this.toPosition(row) : null;
  }

  async createSchedule(input: {
    name: string;
    startTime: string;
    endTime: string;
    workDays: number[];
    graceMinutes: number;
  }): Promise<ScheduleRecord> {
    const created = await this.schedules.create(input);
    return this.toSchedule(created);
  }

  async listSchedules(limit: number, cursor?: Types.ObjectId): Promise<Page<ScheduleRecord>> {
    const rows = await this.schedules
      .find(cursor ? { _id: { $lt: cursor } } : {})
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean<ScheduleRow[]>()
      .exec();
    return pageResult(rows.map((row) => this.toSchedule(row)), limit);
  }

  async findSchedule(id: string): Promise<ScheduleRecord | null> {
    const row = await this.schedules.findById(id).lean<ScheduleRow>().exec();
    return row ? this.toSchedule(row) : null;
  }

  async findSchedulesByIds(ids: string[]): Promise<ScheduleRecord[]> {
    if (ids.length === 0) return [];
    const rows = await this.schedules
      .find({ _id: { $in: ids } })
      .lean<ScheduleRow[]>()
      .exec();
    return rows.map((row) => this.toSchedule(row));
  }

  private toDepartment(row: { _id: unknown; name: string; code: string }): DepartmentRecord {
    return { id: String(row._id), name: row.name, code: row.code };
  }

  private toPosition(row: { _id: unknown; name: string; departmentId: unknown }): PositionRecord {
    return { id: String(row._id), name: row.name, departmentId: String(row.departmentId) };
  }

  private toSchedule(row: {
    _id: unknown;
    name: string;
    startTime: string;
    endTime: string;
    workDays: number[];
    graceMinutes: number;
  }): ScheduleRecord {
    return {
      id: String(row._id),
      name: row.name,
      startTime: row.startTime,
      endTime: row.endTime,
      workDays: row.workDays,
      graceMinutes: row.graceMinutes,
    };
  }
}
