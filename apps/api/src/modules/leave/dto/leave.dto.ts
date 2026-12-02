import { IsIn, IsMongoId, IsOptional } from 'class-validator';
import { IsWorkDate } from '../../../common/is-work-date';
import { PageQueryDto } from '../../../common/dto/page-query.dto';
import { LEAVE_STATUSES, LEAVE_TYPES, type LeaveStatus, type LeaveType } from '../leave-type';

export class CreateLeaveDto {
  @IsMongoId()
  employeeId: string;

  @IsIn(LEAVE_TYPES)
  type: LeaveType;

  @IsWorkDate()
  startDate: string;

  @IsWorkDate()
  endDate: string;
}

export class DecideLeaveDto {
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';
}

export class LeaveQueryDto extends PageQueryDto {
  @IsOptional()
  @IsMongoId()
  employeeId?: string;

  @IsOptional()
  @IsIn(LEAVE_STATUSES)
  status?: LeaveStatus;
}
