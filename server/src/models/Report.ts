import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { CATEGORIES, REPORT_STATUSES, ROAD_CONDITIONS, SEVERITIES, Category, ReportStatus, RoadCondition, Severity } from '../utils/constants';

export interface IAiAnalysis {
  category?: string;
  severity?: string;
  summary?: string;
  confidence?: number;
  observations?: string[];
  safetyNote?: string;
  source?: 'gemini' | 'fallback';
  analyzedAt?: Date;
}

export interface IReport extends Document {
  trackingId: string;
  user: Types.ObjectId;
  title: string;
  description: string;
  category: Category;
  location: { type: 'Point'; coordinates: [number, number] };
  address?: string;
  area: string;
  imageUrl?: string;
  severity: Severity;
  roadCondition: RoadCondition;
  verificationCount: number;
  goneCount: number;
  flagCount: number;
  status: ReportStatus;
  simulated: boolean;
  aiAnalysis?: IAiAnalysis;
  assignedOfficer?: Types.ObjectId;
  completionNote?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    trackingId: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
    description: { type: String, required: true, trim: true, minlength: 8, maxlength: 3000 },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (v: number[]) =>
            Array.isArray(v) && v.length === 2 && v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90,
          message: 'location.coordinates must be [lng, lat]',
        },
      },
    },
    address: { type: String, trim: true, maxlength: 300 },
    area: { type: String, required: true, trim: true, maxlength: 80, index: true },
    imageUrl: { type: String, trim: true },
    severity: { type: String, enum: SEVERITIES, default: 'moderate', index: true },
    roadCondition: { type: String, enum: ROAD_CONDITIONS, default: 'unknown' },
    verificationCount: { type: Number, default: 0, min: 0 },
    goneCount: { type: Number, default: 0, min: 0 },
    flagCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: REPORT_STATUSES, default: 'pending', index: true },
    simulated: { type: Boolean, default: false, index: true },
    aiAnalysis: {
      category: String,
      severity: String,
      summary: String,
      confidence: Number,
      observations: [String],
      safetyNote: String,
      source: { type: String, enum: ['gemini', 'fallback'] },
      analyzedAt: Date,
    },
    assignedOfficer: { type: Schema.Types.ObjectId, ref: 'User' },
    completionNote: { type: String, maxlength: 2000 },
    resolvedAt: { type: Date },
  },
  { timestamps: true },
);

reportSchema.index({ location: '2dsphere' });
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ area: 1, status: 1, createdAt: -1 });
reportSchema.index({ category: 1, severity: 1, status: 1 });
reportSchema.index({ user: 1, createdAt: -1 });

export const Report: Model<IReport> = (mongoose.models.Report as Model<IReport>) || mongoose.model<IReport>('Report', reportSchema);

export const generateTrackingId = (): string => {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');
  return `RRK-${year}-${suffix}`;
};
