import { Type } from 'class-transformer';
import { ArrayNotEmpty, ArrayUnique, IsInt, IsMongoId, IsNotEmpty, IsString, Matches, Max, Min } from 'class-validator';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateDepartmentDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  code: string;
}

export class CreatePositionDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsMongoId()
  departmentId: string;
}

export class CreateScheduleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @Matches(TIME)
  startTime: string;

  @Matches(TIME)
  endTime: string;

  @ArrayNotEmpty()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  workDays: number[];

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(180)
  graceMinutes: number;
}
