import { IsISO8601, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { IsWorkDate } from '../../../common/is-work-date';
import { PageQueryDto } from '../../../common/dto/page-query.dto';

export class ClockDto {
  @IsMongoId()
  employeeId: string;

  @IsOptional()
  @IsISO8601()
  at?: string;
}

export class AdjustAttendanceDto {
  @IsMongoId()
  employeeId: string;

  @IsWorkDate()
  workDate: string;

  @IsISO8601()
  clockIn: string;

  @IsISO8601()
  clockOut: string;

  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class AttendanceQueryDto extends PageQueryDto {
  @IsWorkDate()
  from: string;

  @IsWorkDate()
  to: string;

  @IsOptional()
  @IsMongoId()
  employeeId?: string;
}
