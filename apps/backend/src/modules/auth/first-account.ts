import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { UserRepository } from './user.repository';

/** Creates the first administrator when the database has no accounts yet. */
@Injectable()
export class FirstAccount implements OnModuleInit {
  private readonly logger = new Logger(FirstAccount.name);

  constructor(
    private readonly users: UserRepository,
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    if ((await this.users.count()) > 0) return;

    const email = this.config.get<string>('ADMIN_EMAIL')?.trim() ?? '';
    const password = this.config.get<string>('ADMIN_PASSWORD') ?? '';
    if (!email || !password) {
      this.logger.warn('No accounts exist. Set ADMIN_EMAIL and ADMIN_PASSWORD to create the first administrator.');
      return;
    }
    if (password.length < 8 || password.length > 72) {
      this.logger.warn('ADMIN_PASSWORD must be 8 to 72 characters. The first administrator was not created.');
      return;
    }

    await this.auth.createUser({ email, password, role: 'admin' });
    this.logger.log('Created the first administrator.');
  }
}
