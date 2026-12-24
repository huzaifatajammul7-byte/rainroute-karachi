import { z } from 'zod';
import { CATEGORIES, REPORT_STATUSES, ROAD_CONDITIONS, ROLES, SEVERITIES } from '../utils/constants';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128).regex(/[A-Za-z]/, 'Password must contain a letter').regex(/[0-9]/, 'Password must contain a number'),
  phone: z.string().trim().max(30).optional(),
  area: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  area: z.string().trim().max(80).optional(),
  avatarUrl: z.string().trim().url().optional().or(z.literal('')),
});

const numLike = z.coerce.number();

export const createReportSchema = z.object({
  title: z.string().trim().min(4).max(140),
  description: z.string().trim().min(8).max(3000),
  category: z.enum(CATEGORIES),
  severity: z.enum(SEVERITIES).default('moderate'),
  roadCondition: z.enum(ROAD_CONDITIONS).default('unknown'),
  address: z.string().trim().max(300).optional(),
  area: z.string().trim().min(2).max(80),
  lat: numLike.min(-90).max(90).optional(),
  lng: numLike.min(-180).max(180).optional(),
  // Frontend may send GeoJSON location and/or aiAnalysis as JSON strings (multipart).
  location: z.union([z.string(), z.record(z.unknown())]).optional(),
  aiAnalysis: z.union([z.string(), z.record(z.unknown())]).optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal('')),
  simulated: z.coerce.boolean().optional(),
});

export const updateReportSchema = z.object({
  title: z.string().trim().min(4).max(140).optional(),
  description: z.string().trim().min(8).max(3000).optional(),
  category: z.enum(CATEGORIES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  roadCondition: z.enum(ROAD_CONDITIONS).optional(),
  address: z.string().trim().max(300).optional(),
  area: z.string().trim().min(2).max(80).optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal('')),
  lat: numLike.min(-90).max(90).optional(),
  lng: numLike.min(-180).max(180).optional(),
});

export const verifySchema = z.object({
  decision: z.enum(['confirm', 'gone', 'flag']),
  note: z.string().trim().max(1000).optional(),
  evidenceUrl: z.string().trim().url().optional().or(z.literal('')),
});

export const alertSchema = z.object({
  title: z.string().trim().min(4).max(160),
  message: z.string().trim().min(8).max(1500),
  area: z.string().trim().min(2).max(80),
  severity: z.enum(SEVERITIES).default('moderate'),
  expiresAt: z.coerce.date().optional(),
});

const savedPoint = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  label: z.string().trim().max(200).optional(),
});
export const savedRouteSchema = z
  .object({
    // Frontend sends `name`; older clients send `label`. Accept either.
    name: z.string().trim().min(2).max(120).optional(),
    label: z.string().trim().min(2).max(120).optional(),
    startLabel: z.string().trim().max(200).optional(),
    destinationLabel: z.string().trim().max(200).optional(),
    start: savedPoint,
    destination: savedPoint,
    mode: z.enum(['driving', 'walking', 'cycling', 'motorcycle']).default('driving'),
    riskScore: z.coerce.number().min(0).max(100).optional(),
    riskLevel: z.string().trim().max(30).optional(),
    distanceKm: z.coerce.number().min(0).optional(),
    durationMin: z.coerce.number().min(0).optional(),
  })
  .transform((v) => ({
    ...v,
    label: v.label || v.name || 'Saved route',
    name: v.name || v.label || 'Saved route',
    startLabel: v.startLabel || v.start.label,
    destinationLabel: v.destinationLabel || v.destination.label,
  }));

export const statusSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  note: z.string().trim().max(1000).optional(),
});

export const assignSchema = z.object({
  officerId: z.string().trim().min(1),
  note: z.string().trim().max(1000).optional(),
});

export const roleSchema = z.object({ role: z.enum(ROLES) });

export const officerActionSchema = z.object({
  action: z.enum(['accept', 'start', 'complete']),
  notes: z.string().trim().max(3000).optional(),
  evidenceUrl: z.string().trim().url().optional().or(z.literal('')),
});

export const routePlanSchema = z.object({
  start: z.object({
    lat: z.number(), lng: z.number(), label: z.string().trim().max(200).optional(),
  }),
  destination: z.object({
    lat: z.number(), lng: z.number(), label: z.string().trim().max(200).optional(),
  }),
  mode: z.enum(['driving', 'walking', 'cycling', 'motorcycle']).default('driving'),
});
