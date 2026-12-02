import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ScheduleDocument = HydratedDocument<Schedule>;

@Schema({ timestamps: true, collection: 'schedules' })
export class Schedule {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true })
  startTime: string;

  @Prop({ required: true })
  endTime: string;

  /** 0 is Sunday through 6 is Saturday. */
  @Prop({ type: [Number], required: true })
  workDays: number[];

  @Prop({ required: true, min: 0, default: 0 })
  graceMinutes: number;
}

export const ScheduleSchema = SchemaFactory.createForClass(Schedule);
