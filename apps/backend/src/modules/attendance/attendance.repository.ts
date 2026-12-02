import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { pageResult, type Page } from '../../common/page';
import type { AttendanceRecord, AttendanceStatus } from './attendance.record';
import { AttendanceLog } from './schemas/attendance-log.schema';

type AttendanceRow = AttendanceLog & { _id: Types.ObjectId };

type AttendanceWrite = {
  employeeId: string;
  workDate: string;
  clockIn: Date;
  clockOut?: Date;
  minutesWorked: number;
  status: AttendanceStatus;
  source: 'clock' | 'adjustment';
  adjustmentReason?: string;
};

@Injectable()
export class AttendanceRepository {
  constructor(@InjectModel(AttendanceLog.name) private readonly logs: Model<AttendanceLog>) {}

  async create(input: AttendanceWrite): Promise<AttendanceRecord> {
    const created = await this.logs.create(input);
    return this.toRecord(created);
  }

  async setClockOut(
    id: string,
    input: { clockOut: Date; minutesWorked: number; status: AttendanceStatus },
  ): Promise<AttendanceRecord | null> {
    const row = await this.logs.findByIdAndUpdate(id, input, { new: true }).lean<AttendanceRow>().exec();
    return row ? this.toRecord(row) : null;
  }

  async upsertDay(input: AttendanceWrite & { clockOut: Date; adjustmentReason: string }): Promise<AttendanceRecord> {
    const row = await this.logs
      .findOneAndUpdate({ employeeId: input.employeeId, workDate: input.workDate }, input, {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      })
      .lean<AttendanceRow>()
      .exec();
    return this.toRecord(row);
  }

  async findByEmployeeAndDate(employeeId: string, workDate: string): Promise<AttendanceRecord | null> {
    const row = await this.logs.findOne({ employeeId, workDate }).lean<AttendanceRow>().exec();
    return row ? this.toRecord(row) : null;
  }

  async list(input: {
    from: string;
    to: string;
    employeeId?: string;
    limit: number;
    cursor?: Types.ObjectId;
  }): Promise<Page<AttendanceRecord>> {
    const filter: Record<string, unknown> = {
      workDate: { $gte: input.from, $lte: input.to },
    };
    if (input.employeeId) filter.employeeId = input.employeeId;
    if (input.cursor) filter._id = { $lt: input.cursor };
    const rows = await this.logs
      .find(filter)
      .sort({ _id: -1 })
      .limit(input.limit + 1)
      .lean<AttendanceRow[]>()
      .exec();
    return pageResult(rows.map((row) => this.toRecord(row)), input.limit);
  }

  async findInRange(employeeIds: string[], from: string, to: string): Promise<AttendanceRecord[]> {
    if (employeeIds.length === 0) return [];
    const rows = await this.logs
      .find({ employeeId: { $in: employeeIds }, workDate: { $gte: from, $lte: to } })
      .lean<AttendanceRow[]>()
      .exec();
    return rows.map((row) => this.toRecord(row));
  }

  private toRecord(row: {
    _id: unknown;
    employeeId: unknown;
    workDate: string;
    clockIn: Date;
    clockOut?: Date;
    minutesWorked: number;
    status: AttendanceStatus;
    source: 'clock' | 'adjustment';
    adjustmentReason?: string;
  }): AttendanceRecord {
    return {
      id: String(row._id),
      employeeId: String(row.employeeId),
      workDate: row.workDate,
      clockIn: new Date(row.clockIn).toISOString(),
      clockOut: row.clockOut ? new Date(row.clockOut).toISOString() : undefined,
      minutesWorked: row.minutesWorked,
      status: row.status,
      source: row.source,
      adjustmentReason: row.adjustmentReason,
    };
  }
}
