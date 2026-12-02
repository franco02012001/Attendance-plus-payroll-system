import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { MoneyLine } from '../payroll.calculator';

export type PayslipDocument = HydratedDocument<Payslip>;

@Schema({ _id: false })
class PayslipLine {
  @Prop({ required: true })
  code: string;

  @Prop({ required: true })
  label: string;

  @Prop({ required: true })
  amount: number;
}

const PayslipLineSchema = SchemaFactory.createForClass(PayslipLine);

@Schema({ timestamps: true, collection: 'payslips' })
export class Payslip {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Employee' })
  employeeId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'PayPeriod' })
  payPeriodId: Types.ObjectId;

  @Prop({ type: [PayslipLineSchema], required: true })
  earnings: MoneyLine[];

  @Prop({ type: [PayslipLineSchema], required: true })
  deductions: MoneyLine[];

  @Prop({ required: true })
  gross: number;

  @Prop({ required: true })
  deductionsTotal: number;

  @Prop({ required: true })
  net: number;

  @Prop({ required: true })
  scheduledDays: number;

  @Prop({ required: true })
  payableDays: number;

  @Prop({ required: true })
  minutesWorked: number;

  @Prop({ required: true })
  currency: string;
}

export const PayslipSchema = SchemaFactory.createForClass(Payslip);
PayslipSchema.index({ payPeriodId: 1, employeeId: 1 }, { unique: true });
