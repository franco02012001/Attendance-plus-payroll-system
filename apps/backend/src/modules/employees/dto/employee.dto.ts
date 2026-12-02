import { Type } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { IsWorkDate } from '../../../common/is-work-date';
import { PAY_BASES, type PayBasis } from '../../../common/pay-basis';

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty()
  employeeNumber: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsEmail()
  email: string;

  @IsMongoId()
  departmentId: string;

  @IsMongoId()
  positionId: string;

  @IsMongoId()
  scheduleId: string;

  @IsIn(PAY_BASES)
  payBasis: PayBasis;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  baseRate: number;

  @IsWorkDate()
  hiredAt: string;
}

export class UpdateEmployeeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lastName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsMongoId()
  departmentId?: string;

  @IsOptional()
  @IsMongoId()
  positionId?: string;

  @IsOptional()
  @IsMongoId()
  scheduleId?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';

  @IsOptional()
  @IsIn(PAY_BASES)
  payBasis?: PayBasis;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  baseRate?: number;
}
