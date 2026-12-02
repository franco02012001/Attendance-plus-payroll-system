import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { Role } from '../../common/roles';
import { User } from './schemas/user.schema';

export type UserRecord = {
  id: string;
  email: string;
  role: Role;
  employeeId?: string;
};

type UserRow = {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  role: User['role'];
  employeeId?: Types.ObjectId;
};

@Injectable()
export class UserRepository {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  async create(input: {
    email: string;
    passwordHash: string;
    role: Role;
    employeeId?: string;
  }): Promise<UserRecord> {
    const created = await this.users.create({
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      employeeId: input.employeeId,
    });
    return this.toRecord(created);
  }

  count(): Promise<number> {
    return this.users.countDocuments().exec();
  }

  async findByEmailWithPassword(email: string): Promise<(UserRecord & { passwordHash: string }) | null> {
    const row = await this.users.findOne({ email: email.toLowerCase() }).select('+passwordHash').lean<UserRow>().exec();
    if (!row) return null;
    return { ...this.toRecord(row), passwordHash: row.passwordHash };
  }

  private toRecord(row: {
    _id: unknown;
    email: string;
    role: User['role'];
    employeeId?: unknown;
  }): UserRecord {
    const id = String(row._id);
    return {
      id,
      email: row.email,
      role: row.role,
      employeeId: row.employeeId ? String(row.employeeId) : undefined,
    };
  }
}
