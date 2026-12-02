import { IsMongoId } from 'class-validator';
import { IsWorkDate } from '../../../common/is-work-date';

export class CreatePayPeriodDto {
  @IsWorkDate()
  startDate: string;

  @IsWorkDate()
  endDate: string;
}

export class RunPayrollDto {
  @IsMongoId()
  payPeriodId: string;
}

export class PayslipQueryDto {
  @IsMongoId()
  payPeriodId: string;
}
