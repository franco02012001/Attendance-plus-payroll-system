import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';

export function parseCursor(cursor?: string): Types.ObjectId | undefined {
  if (!cursor) return undefined;
  if (!Types.ObjectId.isValid(cursor)) {
    throw new BadRequestException('Invalid cursor');
  }
  return new Types.ObjectId(cursor);
}
