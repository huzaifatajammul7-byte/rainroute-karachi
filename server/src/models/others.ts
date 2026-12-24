import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { SEVERITIES } from '../utils/constants';

/* ---------------- Verification ---------------- */
export interface IVerification extends Document {
  user: Types.ObjectId;
  report: Types.ObjectId;
  decision: 'confirm' | 'gone' | 'flag';
  note?: string;
  evidenceUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}
const verificationSchema = new Schema<IVerification>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    report: { type: Schema.Types.ObjectId, ref: 'Report', required: true },
    decision: { type: String, enum: ['confirm', 'gone', 'flag'], required: true },
    note: { type: String, maxlength: 1000, trim: true },
    evidenceUrl: { type: String, trim: true },
  },
  { timestamps: true },
);
verificationSchema.index({ user: 1, report: 1 }, { unique: true });
verificationSchema.index({ report: 1, decision: 1 });
export const Verification: Model<IVerification> =
  (mongoose.models.Verification as Model<IVerification>) || mongoose.model<IVerification>('Verification', verificationSchema);

/* ---------------- Assignment ---------------- */
export interface IAssignment extends Document {
  report: Types.ObjectId;
  officer: Types.ObjectId;
  assignedBy: Types.ObjectId;
  status: 'assigned' | 'accepted' | 'in-progress' | 'completed' | 'cancelled';
  note?: string;
  inspectionNotes?: string;
  evidenceUrl?: string;
  acceptedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
const assignmentSchema = new Schema<IAssignment>(
  {
    report: { type: Schema.Types.ObjectId, ref: 'Report', required: true, index: true },
    officer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['assigned', 'accepted', 'in-progress', 'completed', 'cancelled'],
      default: 'assigned',
      index: true,
    },
    note: { type: String, maxlength: 1000, trim: true },
    inspectionNotes: { type: String, maxlength: 3000, trim: true },
    evidenceUrl: { type: String, trim: true },
    acceptedAt: Date,
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true },
);
assignmentSchema.index({ officer: 1, status: 1, createdAt: -1 });
export const Assignment: Model<IAssignment> =
  (mongoose.models.Assignment as Model<IAssignment>) || mongoose.model<IAssignment>('Assignment', assignmentSchema);

/* ---------------- Notification ---------------- */
export interface INotification extends Document {
  user: Types.ObjectId;
  type: string;
  title: string;
  message: string;
  report?: Types.ObjectId;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}
const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true, maxlength: 60 },
    title: { type: String, required: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 1000 },
    report: { type: Schema.Types.ObjectId, ref: 'Report' },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
export const Notification: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) || mongoose.model<INotification>('Notification', notificationSchema);

/* ---------------- Alert ---------------- */
export interface IAlert extends Document {
  title: string;
  message: string;
  area: string;
  severity: (typeof SEVERITIES)[number];
  isActive: boolean;
  expiresAt?: Date;
  createdBy?: Types.ObjectId;
  simulated: boolean;
  createdAt: Date;
  updatedAt: Date;
}
const alertSchema = new Schema<IAlert>(
  {
    title: { type: String, required: true, maxlength: 160, trim: true },
    message: { type: String, required: true, maxlength: 1500, trim: true },
    area: { type: String, required: true, maxlength: 80, trim: true, index: true },
    severity: { type: String, enum: SEVERITIES, default: 'moderate' },
    isActive: { type: Boolean, default: true, index: true },
    expiresAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    simulated: { type: Boolean, default: false },
  },
  { timestamps: true },
);
export const Alert: Model<IAlert> =
  (mongoose.models.Alert as Model<IAlert>) || mongoose.model<IAlert>('Alert', alertSchema);

/* ---------------- StatusHistory ---------------- */
export interface IStatusHistory extends Document {
  report: Types.ObjectId;
  fromStatus?: string;
  toStatus: string;
  changedBy?: Types.ObjectId;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}
const statusHistorySchema = new Schema<IStatusHistory>(
  {
    report: { type: Schema.Types.ObjectId, ref: 'Report', required: true, index: true },
    fromStatus: { type: String },
    toStatus: { type: String, required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, maxlength: 1000 },
  },
  { timestamps: true },
);
statusHistorySchema.index({ report: 1, createdAt: -1 });
export const StatusHistory: Model<IStatusHistory> =
  (mongoose.models.StatusHistory as Model<IStatusHistory>) || mongoose.model<IStatusHistory>('StatusHistory', statusHistorySchema);

/* ---------------- AuditLog ---------------- */
export interface IAuditLog extends Document {
  actor?: Types.ObjectId;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ip?: string;
  createdAt: Date;
  updatedAt: Date;
}
const auditLogSchema = new Schema<IAuditLog>(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    actorEmail: { type: String },
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true },
    entityId: { type: String },
    details: { type: Schema.Types.Mixed },
    ip: { type: String },
  },
  { timestamps: true },
);
auditLogSchema.index({ createdAt: -1 });
export const AuditLog: Model<IAuditLog> =
  (mongoose.models.AuditLog as Model<IAuditLog>) || mongoose.model<IAuditLog>('AuditLog', auditLogSchema);

/* ---------------- Area ---------------- */
export interface IArea extends Document {
  name: string;
  slug: string;
  center: { type: 'Point'; coordinates: [number, number] };
  district?: string;
  createdAt: Date;
  updatedAt: Date;
}
const areaSchema = new Schema<IArea>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    center: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    district: { type: String, trim: true },
  },
  { timestamps: true },
);
areaSchema.index({ center: '2dsphere' });
export const Area: Model<IArea> =
  (mongoose.models.Area as Model<IArea>) || mongoose.model<IArea>('Area', areaSchema);
