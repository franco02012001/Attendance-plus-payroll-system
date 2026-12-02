import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AttendanceLogDocument = HydratedDocument<AttendanceLog>;

@Schema({ timestamps: true, collection: 'attendance_logs' })
export class AttendanceLog {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Employee' })
  employeeId: Types.ObjectId;

  @Prop({ required: true })
  workDate: string;

  @Prop({ required: true })
  clockIn: Date;

  @Prop()
  clockOut?: Date;

  @Prop({ required: true, min: 0, default: 0 })
  minutesWorked: number;

  @Prop({ required: true, enum: ['present', 'late'] })
  status: 'present' | 'late';

  @Prop({ required: true, enum: ['clock', 'adjustment'] })
  source: 'clock' | 'adjustment';

  @Prop({ trim: true })
  adjustmentReason?: string;
}

export const AttendanceLogSchema = SchemaFactory.createForClass(AttendanceLog);
AttendanceLogSchema.index({ employeeId: 1, workDate: 1 }, { unique: true });
