import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { pageResult, type Page } from '../../common/page';
import type { LeaveRecord } from './leave.record';
import type { LeaveStatus, LeaveType } from './leave-type';
import { LeaveRequest } from './schemas/leave-request.schema';

type LeaveRow = LeaveRequest & { _id: Types.ObjectId };

@Injectable()
export class LeaveRepository {
  constructor(@InjectModel(LeaveRequest.name) private readonly requests: Model<LeaveRequest>) {}

  async create(input: Omit<LeaveRecord, 'id' | 'status'> & { status: LeaveStatus }): Promise<LeaveRecord> {
    const created = await this.requests.create(input);
    return this.toRecord(created);
  }

  async findById(id: string): Promise<LeaveRecord | null> {
    const row = await this.requests.findById(id).lean<LeaveRow>().exec();
    return row ? this.toRecord(row) : null;
  }

  async decide(id: string, status: 'approved' | 'rejected'): Promise<LeaveRecord | null> {
    const row = await this.requests
      .findOneAndUpdate({ _id: id, status: 'pending' }, { status }, { new: true })
      .lean<LeaveRow>()
      .exec();
    return row ? this.toRecord(row) : null;
  }

  async findOverlap(employeeId: string, startDate: string, endDate: string): Promise<LeaveRecord | null> {
    const row = await this.requests
      .findOne({
        employeeId,
        status: { $in: ['pending', 'approved'] },
        startDate: { $lte: endDate },
        endDate: { $gte: startDate },
      })
      .lean<LeaveRow>()
      .exec();
    return row ? this.toRecord(row) : null;
  }

  async list(input: {
    limit: number;
    cursor?: Types.ObjectId;
    employeeId?: string;
    status?: LeaveStatus;
  }): Promise<Page<LeaveRecord>> {
    const filter: Record<string, unknown> = {};
    if (input.cursor) filter._id = { $lt: input.cursor };
    if (input.employeeId) filter.employeeId = input.employeeId;
    if (input.status) filter.status = input.status;
    const rows = await this.requests
      .find(filter)
      .sort({ _id: -1 })
      .limit(input.limit + 1)
      .lean<LeaveRow[]>()
      .exec();
    return pageResult(rows.map((row) => this.toRecord(row)), input.limit);
  }

  async findApprovedForEmployees(employeeIds: string[], from: string, to: string): Promise<LeaveRecord[]> {
    if (employeeIds.length === 0) return [];
    const rows = await this.requests
      .find({
        employeeId: { $in: employeeIds },
        status: 'approved',
        startDate: { $lte: to },
        endDate: { $gte: from },
      })
      .lean<LeaveRow[]>()
      .exec();
    return rows.map((row) => this.toRecord(row));
  }

  private toRecord(row: {
    _id: unknown;
    employeeId: unknown;
    type: LeaveType;
    startDate: string;
    endDate: string;
    status: LeaveStatus;
    paid: boolean;
  }): LeaveRecord {
    return {
      id: String(row._id),
      employeeId: String(row.employeeId),
      type: row.type,
      startDate: row.startDate,
      endDate: row.endDate,
      status: row.status,
      paid: row.paid,
    };
  }
}
