import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PayPeriodDocument = HydratedDocument<PayPeriod>;

@Schema({ timestamps: true, collection: 'pay_periods' })
export class PayPeriod {
  @Prop({ required: true })
  startDate: string;

  @Prop({ required: true })
  endDate: string;

  @Prop({ required: true, enum: ['open', 'processing', 'processed'], default: 'open' })
  status: 'open' | 'processing' | 'processed';
}

export const PayPeriodSchema = SchemaFactory.createForClass(PayPeriod);
PayPeriodSchema.index({ startDate: 1, endDate: 1 }, { unique: true });
