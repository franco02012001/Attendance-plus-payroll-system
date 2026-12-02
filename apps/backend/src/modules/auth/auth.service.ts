import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { isDuplicateKey } from '../../common/mongo';
import { EmployeesService } from '../employees/employees.service';
import type { CreateUserDto, LoginDto } from './dto/auth.dto';
import { TokenService } from './token.service';
import { UserRepository, type UserRecord } from './user.repository';

const PASSWORD_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
    private readonly employees: EmployeesService,
  ) {}

  async login(dto: LoginDto): Promise<{ accessToken: string; role: UserRecord['role'] }> {
    const user = await this.users.findByEmailWithPassword(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return { accessToken: this.tokens.sign(user), role: user.role };
  }

  async createUser(dto: CreateUserDto): Promise<UserRecord> {
    if (dto.role === 'employee' && !dto.employeeId) {
      throw new BadRequestException('An employee account needs an employee record');
    }
    if (dto.employeeId) {
      await this.employees.require(dto.employeeId);
    }
    const passwordHash = await bcrypt.hash(dto.password, PASSWORD_ROUNDS);
    try {
      return await this.users.create({
        email: dto.email,
        passwordHash,
        role: dto.role,
        employeeId: dto.employeeId,
      });
    } catch (error) {
      if (isDuplicateKey(error)) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }
}
