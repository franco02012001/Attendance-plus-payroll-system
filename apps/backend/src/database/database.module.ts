import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: withDatabase(config.getOrThrow<string>('MONGODB_URI')),
      }),
    }),
  ],
})
export class DatabaseModule {}

/** Atlas addresses often omit the database, and Mongoose then writes into `test`. */
function withDatabase(uri: string): string {
  const scheme = uri.indexOf('://');
  if (scheme < 0) return uri;
  const rest = uri.slice(scheme + 3);
  const slash = rest.indexOf('/');
  const path = slash < 0 ? '' : rest.slice(slash + 1);
  const name = path.split('?')[0];
  if (name.length > 0) return uri;
  const query = path.includes('?') ? path.slice(path.indexOf('?')) : '';
  const base = slash < 0 ? uri : uri.slice(0, scheme + 3 + slash);
  return `${base}/attendance_payroll${query}`;
}
