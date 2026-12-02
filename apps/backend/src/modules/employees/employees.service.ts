import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { parseCursor } from '../../common/cursor';
import { isDuplicateKey } from '../../common/mongo';
import type { Page } from '../../common/page';
import { OrganizationService } from '../organization/organization.service';
import type { CreateEmployeeDto, UpdateEmployeeDto } from './dto/employee.dto';
import type { EmployeeRecord } from './employee.record';
import { EmployeesRepository } from './employees.repository';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly repository: EmployeesRepository,
    private readonly organization: OrganizationService,
  ) {}

  async create(dto: CreateEmployeeDto): Promise<EmployeeRecord> {
    await this.organization.assertAssignment(dto.departmentId, dto.positionId, dto.scheduleId);
    try {
      return await this.repository.create({
        employeeNumber: dto.employeeNumber.trim(),
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        email: dto.email.trim().toLowerCase(),
        departmentId: dto.departmentId,
        positionId: dto.positionId,
        scheduleId: dto.scheduleId,
        status: 'active',
        payBasis: dto.payBasis,
        baseRate: dto.baseRate,
        hiredAt: dto.hiredAt,
      });
    } catch (error) {
      if (isDuplicateKey(error)) throw new ConflictException('Employee number or email already exists');
      throw error;
    }
  }

  async update(id: string, dto: UpdateEmployeeDto): Promise<EmployeeRecord> {
    const current = await this.require(id);
    const departmentId = dto.departmentId ?? current.departmentId;
    const positionId = dto.positionId ?? current.positionId;
    const scheduleId = dto.scheduleId ?? current.scheduleId;
    await this.organization.assertAssignment(departmentId, positionId, scheduleId);
    try {
      const updated = await this.repository.update(id, {
        firstName: dto.firstName?.trim() ?? current.firstName,
        lastName: dto.lastName?.trim() ?? current.lastName,
        email: dto.email?.trim().toLowerCase() ?? current.email,
        departmentId,
        positionId,
        scheduleId,
        status: dto.status ?? current.status,
        payBasis: dto.payBasis ?? current.payBasis,
        baseRate: dto.baseRate ?? current.baseRate,
      });
      if (!updated) throw new NotFoundException('Employee not found');
      return updated;
    } catch (error) {
      if (isDuplicateKey(error)) throw new ConflictException('Employee email already exists');
      throw error;
    }
  }

  list(limit: number, cursor?: string): Promise<Page<EmployeeRecord>> {
    return this.repository.list(limit, parseCursor(cursor));
  }

  async require(id: string): Promise<EmployeeRecord> {
    const employee = await this.repository.findById(id);
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async requireActive(id: string): Promise<EmployeeRecord> {
    const employee = await this.require(id);
    if (employee.status !== 'active') throw new NotFoundException('Employee is not active');
    return employee;
  }

  findActive(): Promise<EmployeeRecord[]> {
    return this.repository.findActive();
  }
}
