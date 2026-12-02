import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { pageResult, type Page } from '../../common/page';
import type { EmployeeRecord } from './employee.record';
import { Employee } from './schemas/employee.schema';

type EmployeeRow = Employee & { _id: Types.ObjectId };

@Injectable()
export class EmployeesRepository {
  constructor(@InjectModel(Employee.name) private readonly employees: Model<Employee>) {}

  async create(input: Omit<EmployeeRecord, 'id'>): Promise<EmployeeRecord> {
    const created = await this.employees.create(input);
    return this.toRecord(created);
  }

  async update(id: string, input: Partial<Omit<EmployeeRecord, 'id' | 'employeeNumber' | 'hiredAt'>>): Promise<EmployeeRecord | null> {
    const row = await this.employees.findByIdAndUpdate(id, input, { new: true }).lean<EmployeeRow>().exec();
    return row ? this.toRecord(row) : null;
  }

  async list(limit: number, cursor?: Types.ObjectId): Promise<Page<EmployeeRecord>> {
    const rows = await this.employees
      .find(cursor ? { _id: { $lt: cursor } } : {})
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean<EmployeeRow[]>()
      .exec();
    return pageResult(rows.map((row) => this.toRecord(row)), limit);
  }

  async findById(id: string): Promise<EmployeeRecord | null> {
    const row = await this.employees.findById(id).lean<EmployeeRow>().exec();
    return row ? this.toRecord(row) : null;
  }

  /** A pay run must include every active employee. This is not a screen list. */
  async findActive(): Promise<EmployeeRecord[]> {
    const rows = await this.employees.find({ status: 'active' }).lean<EmployeeRow[]>().exec();
    return rows.map((row) => this.toRecord(row));
  }

  private toRecord(row: {
    _id: unknown;
    employeeNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    departmentId: unknown;
    positionId: unknown;
    scheduleId: unknown;
    status: 'active' | 'inactive';
    payBasis: EmployeeRecord['payBasis'];
    baseRate: number;
    hiredAt: string;
  }): EmployeeRecord {
    return {
      id: String(row._id),
      employeeNumber: row.employeeNumber,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      departmentId: String(row.departmentId),
      positionId: String(row.positionId),
      scheduleId: String(row.scheduleId),
      status: row.status,
      payBasis: row.payBasis,
      baseRate: row.baseRate,
      hiredAt: row.hiredAt,
    };
  }
}
