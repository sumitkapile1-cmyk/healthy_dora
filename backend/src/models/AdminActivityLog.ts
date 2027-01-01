import { Document, Schema, model } from 'mongoose';

export interface IAdminActivityLog extends Document {
  action: string;
  adminEmail: string;
  targetType: string;
  targetId?: string;
  summary: string;
  createdAt: Date;
}

const adminActivityLogSchema = new Schema<IAdminActivityLog>(
  {
    action: { type: String, required: true, index: true },
    adminEmail: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: String,
    summary: { type: String, required: true },
  },
  { timestamps: true }
);

adminActivityLogSchema.index({ createdAt: -1 });

export const AdminActivityLog = model<IAdminActivityLog>('AdminActivityLog', adminActivityLogSchema);
