import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import jwt from 'jsonwebtoken';
import { isRole, type AuthUser, type Role } from '../../common/roles';

type SignableUser = {
  id: string;
  role: Role;
  employeeId?: string;
};

@Injectable()
export class TokenService {
  constructor(private readonly config: ConfigService) {}

  /** A workday session. Payroll access should not linger in a browser. */
  sign(user: SignableUser): string {
    return jwt.sign(
      { sub: user.id, role: user.role, employeeId: user.employeeId },
      this.secret(),
      { expiresIn: '8h', algorithm: 'HS256' },
    );
  }

  verify(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.secret(), { algorithms: ['HS256'] });
      if (typeof payload === 'string' || typeof payload.sub !== 'string' || !isRole(payload.role)) {
        throw new UnauthorizedException();
      }
      return {
        userId: payload.sub,
        role: payload.role,
        employeeId: typeof payload.employeeId === 'string' ? payload.employeeId : undefined,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException();
    }
  }

  private secret(): string {
    return this.config.getOrThrow<string>('JWT_SECRET');
  }
}
