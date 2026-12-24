import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { ROLES, Role } from '../utils/constants';

export interface ISavedRoute {
  _id?: Types.ObjectId;
  label: string;
  name?: string;
  startLabel?: string;
  destinationLabel?: string;
  start: { lat: number; lng: number; label?: string };
  destination: { lat: number; lng: number; label?: string };
  mode: string;
  riskScore?: number;
  riskLevel?: string;
  distanceKm?: number;
  durationMin?: number;
  createdAt?: Date;
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  area?: string;
  avatarUrl?: string;
  role: Role;
  isActive: boolean;
  savedRoutes: ISavedRoute[];
  createdAt: Date;
  updatedAt: Date;
}

const pointSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    label: { type: String, trim: true, maxlength: 200 },
  },
  { _id: false },
);

const savedRouteSchema = new Schema<ISavedRoute>(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    name: { type: String, trim: true, maxlength: 120 },
    startLabel: { type: String, trim: true, maxlength: 200 },
    destinationLabel: { type: String, trim: true, maxlength: 200 },
    start: { type: pointSchema, required: true },
    destination: { type: pointSchema, required: true },
    mode: { type: String, default: 'driving' },
    riskScore: { type: Number, min: 0, max: 100 },
    riskLevel: { type: String, trim: true, maxlength: 30 },
    distanceKm: { type: Number, min: 0 },
    durationMin: { type: Number, min: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, maxlength: 30 },
    area: { type: String, trim: true, maxlength: 80 },
    avatarUrl: { type: String, trim: true },
    role: { type: String, enum: ROLES, default: 'citizen', index: true },
    isActive: { type: Boolean, default: true },
    savedRoutes: { type: [savedRouteSchema], default: [] },
  },
  { timestamps: true },
);

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

export const User: Model<IUser> = (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', userSchema);
