import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { PAY_BASES, type PayBasis } from '../../../common/pay-basis';

export type EmployeeDocument = HydratedDocument<Employee>;

@Schema({ timestamps: true, collection: 'employees' })
export class Employee {
  @Prop({ required: true, unique: true, trim: true })
  employeeNumber: string;

  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Department' })
  departmentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Position' })
  positionId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Schedule' })
  scheduleId: Types.ObjectId;

  @Prop({ required: true, enum: ['active', 'inactive'], default: 'active' })
  status: 'active' | 'inactive';

  @Prop({ required: true, enum: PAY_BASES })
  payBasis: PayBasis;

  /** Minor currency units. Payroll never uses floating-point money. */
  @Prop({ required: true, min: 0 })
  baseRate: number;

  @Prop({ required: true })
  hiredAt: string;
}

export const EmployeeSchema = SchemaFactory.createForClass(Employee);
EmployeeSchema.index({ departmentId: 1, status: 1 });
