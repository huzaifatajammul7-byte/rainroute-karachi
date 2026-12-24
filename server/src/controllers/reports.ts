import mongoose from 'mongoose';
import { Request, Response } from 'express';
import { Report, generateTrackingId } from '../models/Report';
import { StatusHistory, Verification } from '../models/others';
import { isAdmin } from '../middleware/auth';
import { ApiError, asyncHandler, escapeRegex, ok, pageMeta, pagination } from '../utils/http';
import { createReportSchema, updateReportSchema, verifySchema } from '../validators/schemas';
import { storeImage } from '../services/uploads';
import { audit, notifyUser, recordStatus } from '../services/notify';
import { emitPublic } from '../sockets';
import { analyzeIncident } from '../services/ai';

export const findReport = async (id: string) => {
  if (mongoose.isValidObjectId(id)) {
    const byId = await Report.findById(id);
    if (byId) return byId;
  }
  return Report.findOne({ trackingId: id.toUpperCase() });
};

const populateReporter = (q: mongoose.Query<unknown, unknown>) => q.populate('user', 'name area');

export const buildReportFilter = (req: Request): Record<string, unknown> => {
  const filter: Record<string, unknown> = {};
  const { category, severity, status, area, search, simulated, mine } = req.query;
  if (category) filter.category = String(category);
  if (severity) filter.severity = String(severity);
  if (status) filter.status = String(status);
  if (area) filter.area = new RegExp(`^${escapeRegex(String(area))}$`, 'i');
  if (simulated !== undefined) filter.simulated = String(simulated) === 'true';
  if (mine === 'true' && req.user) filter.user = req.user.id;
  if (search) {
    const rx = new RegExp(escapeRegex(String(search)), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { address: rx }, { area: rx }, { trackingId: rx }];
  }
  return filter;
};

const sortFor = (req: Request): Record<string, 1 | -1> => {
  switch (String(req.query.sort || 'newest')) {
    case 'oldest': return { createdAt: 1 };
    case 'severity': return { severity: -1, createdAt: -1 };
    case 'mostVerified': return { verificationCount: -1, createdAt: -1 };
    default: return { createdAt: -1 };
  }
};

export const listReports = asyncHandler(async (req: Request, res: Response) => {
  if (String(req.query.mine || '') === 'true' && !req.user) {
    throw new ApiError(401, 'Authentication required to list your reports (mine=true).');
  }
  const filter = buildReportFilter(req);
  const { page, limit, skip } = pagination(req);
  const [reports, total] = await Promise.all([
    populateReporter(Report.find(filter).sort(sortFor(req)).skip(skip).limit(limit)).lean(),
    Report.countDocuments(filter),
  ]);
  ok(res, { reports }, 200, pageMeta(total, page, limit));
});

export const nearbyReports = asyncHandler(async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radiusKm = Math.min(50, Math.max(0.1, Number(req.query.radiusKm || 5)));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new ApiError(400, 'Query parameters lat and lng are required numbers.');
  }
  const reports = await populateReporter(
    Report.find({
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusKm * 1000,
        },
      },
    }).limit(100),
  ).lean();
  ok(res, { reports, radiusKm, center: { lat, lng } });
});

export const getReport = asyncHandler(async (req: Request, res: Response) => {
  const report = await findReport(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');
  await report.populate('user', 'name area');
  const [history, verifications] = await Promise.all([
    StatusHistory.find({ report: report._id }).sort({ createdAt: 1 }).populate('changedBy', 'name role').lean(),
    Verification.find({ report: report._id }).sort({ createdAt: -1 }).populate('user', 'name area').lean(),
  ]);
  ok(res, { report, history, verifications });
});

const parseJsonMaybe = (value: unknown): Record<string, unknown> | undefined => {
  if (!value) return undefined;
  if (typeof value === 'object') return value as Record<string, unknown>;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' ? parsed : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
};

const sanitizeAiAnalysis = (raw: unknown): Record<string, unknown> | undefined => {
  const obj = parseJsonMaybe(raw);
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  if (typeof obj.category === 'string') out.category = obj.category.slice(0, 60);
  if (typeof obj.severity === 'string') out.severity = obj.severity.slice(0, 30);
  if (typeof obj.summary === 'string') out.summary = obj.summary.slice(0, 600);
  if (typeof obj.confidence === 'number') out.confidence = Math.min(1, Math.max(0, obj.confidence));
  if (Array.isArray(obj.observations)) {
    out.observations = obj.observations.filter((o) => typeof o === 'string').slice(0, 8);
  }
  if (typeof obj.safetyNote === 'string') out.safetyNote = obj.safetyNote.slice(0, 600);
  if (obj.source === 'gemini' || obj.source === 'fallback') out.source = obj.source;
  if (!Object.keys(out).length) return undefined;
  out.analyzedAt = new Date();
  return out;
};

export const createReport = asyncHandler(async (req: Request, res: Response) => {
  const body = createReportSchema.parse(req.body);

  // Coordinates may arrive as lat/lng fields and/or GeoJSON `location`
  // (object or JSON-stringified, as multipart clients send it).
  let lat = body.lat;
  let lng = body.lng;
  const geo = parseJsonMaybe(body.location);
  if ((lat === undefined || lng === undefined) && geo) {
    const coords = (geo as { coordinates?: unknown }).coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
      lng = Number(coords[0]);
      lat = Number(coords[1]);
    } else if (typeof geo.lat === 'number' && typeof geo.lng === 'number') {
      lat = geo.lat;
      lng = geo.lng;
    }
  }
  if (lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng) ||
      lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new ApiError(400, 'Valid location is required: send lat & lng, or a GeoJSON location {type:"Point",coordinates:[lng,lat]}.');
  }

  let imageUrl = body.imageUrl || undefined;
  if (req.file) {
    const stored = await storeImage(req, req.file);
    imageUrl = stored.url;
  }
  let trackingId = generateTrackingId();
  while (await Report.exists({ trackingId })) trackingId = generateTrackingId();

  // Prefer a valid client-supplied aiAnalysis (e.g. from /ai/analyze);
  // otherwise best-effort server AI enrichment. Submission must succeed
  // even if AI is unavailable.
  let aiAnalysis = sanitizeAiAnalysis(body.aiAnalysis);
  if (!aiAnalysis) {
    try {
      const ai = await analyzeIncident({
        title: body.title, description: body.description, area: body.area,
        lat, lng, image: req.file,
      });
      aiAnalysis = {
        category: ai.category, severity: ai.severity, summary: ai.summary,
        confidence: ai.confidence, observations: ai.observations,
        safetyNote: ai.safetyNote, source: ai.source, analyzedAt: new Date(),
      };
    } catch {
      aiAnalysis = undefined;
    }
  }

  const report = await Report.create({
    trackingId,
    user: req.user!.id,
    title: body.title,
    description: body.description,
    category: body.category,
    severity: body.severity,
    roadCondition: body.roadCondition,
    address: body.address,
    area: body.area,
    location: { type: 'Point', coordinates: [lng, lat] },
    imageUrl,
    simulated: false,
    status: 'pending',
    aiAnalysis,
  });
  await report.populate('user', 'name area');
  await recordStatus({ reportId: String(report._id), toStatus: 'pending', changedBy: req.user!.id, note: 'Report submitted.' });
  await audit({ actorId: req.user!.id, actorEmail: req.user!.email, action: 'report.create', entity: 'Report', entityId: String(report._id), details: { trackingId }, ip: req.ip });
  emitPublic('report:new', { report });
  ok(res, { report }, 201);
});

const assertCanModify = (req: Request, ownerId: unknown) => {
  if (isAdmin(req)) return;
  if (String(ownerId) !== req.user!.id) throw new ApiError(403, 'You can only modify your own reports.');
};

export const updateReport = asyncHandler(async (req: Request, res: Response) => {
  const report = await findReport(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');
  assertCanModify(req, report.user);
  const body = updateReportSchema.parse(req.body);
  const { lat, lng, ...rest } = body;
  Object.assign(report, rest);
  if (lat !== undefined && lng !== undefined) {
    report.location = { type: 'Point', coordinates: [lng, lat] };
  }
  await report.save();
  await report.populate('user', 'name area');
  await audit({ actorId: req.user!.id, actorEmail: req.user!.email, action: 'report.update', entity: 'Report', entityId: String(report._id), ip: req.ip });
  emitPublic('report:updated', { report });
  ok(res, { report });
});

export const deleteReport = asyncHandler(async (req: Request, res: Response) => {
  const report = await findReport(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');
  assertCanModify(req, report.user);
  await Verification.deleteMany({ report: report._id });
  await report.deleteOne();
  await audit({ actorId: req.user!.id, actorEmail: req.user!.email, action: 'report.delete', entity: 'Report', entityId: String(report._id), details: { trackingId: report.trackingId }, ip: req.ip });
  emitPublic('report:updated', { reportId: String(report._id), trackingId: report.trackingId, deleted: true });
  ok(res, { message: 'Report deleted.' });
});

export const verifyReport = asyncHandler(async (req: Request, res: Response) => {
  const body = verifySchema.parse(req.body);
  const report = await findReport(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');
  if (String(report.user) === req.user!.id && body.decision !== 'flag') {
    // Reporter can still flag own report for correction, but cannot self-confirm.
    throw new ApiError(400, 'You cannot verify your own report. Community members must confirm it.');
  }

  const existing = await Verification.findOne({ user: req.user!.id, report: report._id });
  const previousDecision = existing?.decision;
  const verification = await Verification.findOneAndUpdate(
    { user: req.user!.id, report: report._id },
    { $set: { decision: body.decision, note: body.note, evidenceUrl: body.evidenceUrl || undefined } },
    { upsert: true, new: true },
  );

  // Recount from source of truth so vote changes stay consistent.
  const counts = await Verification.aggregate([
    { $match: { report: report._id } },
    { $group: { _id: '$decision', count: { $sum: 1 } } },
  ]);
  const byDecision = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  report.verificationCount = byDecision.confirm || 0;
  report.goneCount = byDecision.gone || 0;
  report.flagCount = byDecision.flag || 0;

  // Community evidence can promote pending -> verified, but never auto-resolve or declare safe.
  let statusNote: string | undefined;
  if (report.status === 'pending' && report.verificationCount >= 3) {
    report.status = 'verified';
    statusNote = 'Auto-promoted to verified after 3 community confirmations (admin can override).';
  }
  const ownerId = String(report.user);
  await report.save();
  if (statusNote) {
    await recordStatus({ reportId: String(report._id), fromStatus: 'pending', toStatus: 'verified', note: statusNote });
  }
  await report.populate('user', 'name area');

  if (ownerId !== req.user!.id) {
    await notifyUser({
      userId: ownerId,
      type: 'verification',
      title: 'Community update on your report',
      message: `A community member marked your report ${report.trackingId} as "${body.decision}". Confirmations: ${report.verificationCount}, gone: ${report.goneCount}, flags: ${report.flagCount}.`,
      reportId: String(report._id),
    });
  }
  await audit({
    actorId: req.user!.id, actorEmail: req.user!.email, action: 'report.verify', entity: 'Report',
    entityId: String(report._id), details: { decision: body.decision, previousDecision }, ip: req.ip,
  });
  emitPublic('verification:updated', {
    reportId: String(report._id), trackingId: report.trackingId,
    verificationCount: report.verificationCount, goneCount: report.goneCount,
    flagCount: report.flagCount, status: report.status,
  });
  emitPublic('report:updated', { report });
  ok(res, { report, verification });
});
