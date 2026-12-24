import { Request, Response } from 'express';
import { aiConfigured, cloudinaryConfigured } from '../config/env';
import { dbStatus } from '../config/db';
import { Alert, Area, Notification } from '../models/others';
import { Report } from '../models/Report';
import { ApiError, asyncHandler, ok, pageMeta, pagination } from '../utils/http';
import { alertSchema } from '../validators/schemas';
import { getOverview } from '../services/analytics';
import { analyzeIncident, dailySummary } from '../services/ai';
import { storeImage } from '../services/uploads';
import { audit } from '../services/notify';
import { emitPublic } from '../sockets';
import { ACTIVE_STATUSES } from '../utils/constants';

export const health = asyncHandler(async (_req: Request, res: Response) => {
  ok(res, {
    status: 'ok',
    db: dbStatus(),
    aiConfigured: aiConfigured(),
    cloudinaryConfigured: cloudinaryConfigured(),
    time: new Date().toISOString(),
  });
});

export const analyticsOverview = asyncHandler(async (_req: Request, res: Response) => {
  ok(res, await getOverview());
});

export const listAlerts = asyncHandler(async (_req: Request, res: Response) => {
  const alerts = await Alert.find({
    isActive: true,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  }).sort({ createdAt: -1 }).lean();
  ok(res, { alerts });
});

export const createAlert = asyncHandler(async (req: Request, res: Response) => {
  const body = alertSchema.parse(req.body);
  const alert = await Alert.create({ ...body, createdBy: req.user!.id, isActive: true });
  await audit({ actorId: req.user!.id, actorEmail: req.user!.email, action: 'alert.create', entity: 'Alert', entityId: String(alert._id), ip: req.ip });
  emitPublic('alert:new', { alert });
  ok(res, { alert }, 201);
});

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = pagination(req);
  const filter = { user: req.user!.id };
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);
  ok(res, { notifications, unreadCount }, 200, pageMeta(total, page, limit));
});

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user!.id },
    { $set: { isRead: true } },
    { new: true },
  );
  if (!notification) throw new ApiError(404, 'Notification not found.');
  ok(res, { notification });
});

export const markAllNotificationsRead = asyncHandler(async (req: Request, res: Response) => {
  const result = await Notification.updateMany(
    { user: req.user!.id, isRead: false },
    { $set: { isRead: true } },
  );
  ok(res, { updated: result.modifiedCount });
});

export const listAreas = asyncHandler(async (_req: Request, res: Response) => {
  const areas = await Area.find().sort({ name: 1 }).lean();
  const counts = await Report.aggregate([
    { $match: { status: { $in: ACTIVE_STATUSES } } },
    { $group: { _id: '$area', activeHazards: { $sum: 1 } } },
  ]);
  const byArea = Object.fromEntries(counts.map((c) => [c._id, c.activeHazards]));
  ok(res, {
    areas: areas.map((a) => ({
      ...a,
      lat: a.center.coordinates[1],
      lng: a.center.coordinates[0],
      activeHazards: byArea[a.name] || 0,
    })),
  });
});

export const upload = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new ApiError(400, 'No image provided. Send multipart form-data with field "image".');
  const result = await storeImage(req, req.file);
  ok(res, result, 201);
});

export const aiAnalyze = asyncHandler(async (req: Request, res: Response) => {
  const { title, description, area, lat, lng } = req.body || {};
  const result = await analyzeIncident({
    title: title ? String(title) : undefined,
    description: description ? String(description) : undefined,
    area: area ? String(area) : undefined,
    lat: lat !== undefined && lat !== '' ? Number(lat) : undefined,
    lng: lng !== undefined && lng !== '' ? Number(lng) : undefined,
    image: req.file,
  });
  ok(res, result);
});

export const aiDailySummary = asyncHandler(async (_req: Request, res: Response) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const [totalToday, activeHazards, critical, hotspotRows, overview] = await Promise.all([
    Report.countDocuments({ createdAt: { $gte: startOfDay } }),
    Report.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
    Report.countDocuments({ severity: 'critical', status: { $in: ACTIVE_STATUSES } }),
    Report.aggregate([
      { $group: { _id: '$area', reports: { $sum: 1 }, activeHazards: { $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0] } } } },
      { $sort: { reports: -1 } },
      { $limit: 5 },
    ]),
    getOverview(),
  ]);
  const result = await dailySummary({
    totalToday,
    activeHazards,
    critical,
    hotspots: hotspotRows.map((h) => ({ area: String(h._id), reports: h.reports, activeHazards: h.activeHazards })),
    byCategory: overview.byCategory,
  });
  ok(res, result);
});
