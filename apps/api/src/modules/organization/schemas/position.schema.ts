import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PositionDocument = HydratedDocument<Position>;

@Schema({ timestamps: true, collection: 'positions' })
export class Position {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Department' })
  departmentId: Types.ObjectId;
}

export const PositionSchema = SchemaFactory.createForClass(Position);
PositionSchema.index({ departmentId: 1, name: 1 }, { unique: true });
