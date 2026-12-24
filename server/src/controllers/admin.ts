import { Request, Response } from 'express';
import { Report } from '../models/Report';
import { User } from '../models/User';
import { Assignment, AuditLog } from '../models/others';
import { ApiError, asyncHandler, escapeRegex, ok, pageMeta, pagination } from '../utils/http';
import { assignSchema, roleSchema, statusSchema } from '../validators/schemas';
import { buildReportFilter, findReport } from './reports';
import { publicUser } from './auth';
import { audit, notifyUser, recordStatus } from '../services/notify';
import { emitPublic, emitToUser } from '../sockets';
import { getOverview } from '../services/analytics';

export const adminListReports = asyncHandler(async (req: Request, res: Response) => {
  const filter = buildReportFilter(req);
  const { page, limit, skip } = pagination(req);
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('user', 'name area email').populate('assignedOfficer', 'name area').lean(),
    Report.countDocuments(filter),
  ]);
  ok(res, { reports }, 200, pageMeta(total, page, limit));
});

export const adminUpdateStatus = asyncHandler(async (req: Request, res: Response) => {
  const body = statusSchema.parse(req.body);
  const report = await findReport(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');
  const fromStatus = report.status;
  report.status = body.status;
  if (body.status === 'resolved') report.resolvedAt = new Date();
  if (body.status !== 'resolved') report.resolvedAt = undefined;
  await report.save();
  await report.populate('user', 'name area');
  await recordStatus({ reportId: String(report._id), fromStatus, toStatus: body.status, changedBy: req.user!.id, note: body.note });
  const ownerId = String((report.user as unknown as { _id?: unknown })?._id || report.user);
  if (ownerId !== req.user!.id) {
    await notifyUser({
      userId: ownerId, type: 'status-update', title: 'Report status updated',
      message: `Your report ${report.trackingId} is now "${body.status}".${body.note ? ` Note: ${body.note}` : ''}`,
      reportId: String(report._id),
    });
  }
  await audit({ actorId: req.user!.id, actorEmail: req.user!.email, action: 'admin.report.status', entity: 'Report', entityId: String(report._id), details: { fromStatus, toStatus: body.status, note: body.note }, ip: req.ip });
  emitPublic('report:updated', { report });
  ok(res, { report });
});

export const adminAssign = asyncHandler(async (req: Request, res: Response) => {
  const body = assignSchema.parse(req.body);
  const report = await findReport(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');
  const officer = await User.findById(body.officerId).lean();
  if (!officer) throw new ApiError(404, 'Officer not found.');
  if (officer.role !== 'field-officer' && officer.role !== 'admin' && officer.role !== 'super-admin') {
    throw new ApiError(400, 'Selected user is not a field officer.');
  }
  const fromStatus = report.status;
  const assignment = await Assignment.create({
    report: report._id, officer: officer._id, assignedBy: req.user!.id,
    status: 'assigned', note: body.note,
  });
  report.status = 'assigned';
  report.assignedOfficer = officer._id;
  await report.save();
  await report.populate('user', 'name area');
  await recordStatus({ reportId: String(report._id), fromStatus, toStatus: 'assigned', changedBy: req.user!.id, note: body.note || `Assigned to ${officer.name}.` });
  await notifyUser({
    userId: String(officer._id), type: 'assignment', title: 'New field assignment',
    message: `You were assigned to ${report.trackingId}: ${report.title} (${report.area}).${body.note ? ` Note: ${body.note}` : ''}`,
    reportId: String(report._id),
  });
  await audit({ actorId: req.user!.id, actorEmail: req.user!.email, action: 'admin.report.assign', entity: 'Assignment', entityId: String(assignment._id), details: { reportId: String(report._id), officerId: String(officer._id) }, ip: req.ip });
  emitToUser(String(officer._id), 'assignment:updated', { assignment, report });
  emitPublic('report:updated', { report });
  ok(res, { assignment, report }, 201);
});

export const adminListUsers = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (req.query.role) filter.role = String(req.query.role);
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { area: rx }];
  }
  const { page, limit, skip } = pagination(req);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  ok(res, { users: users.map((u) => publicUser(u as unknown as Record<string, unknown>)) }, 200, pageMeta(total, page, limit));
});

export const adminUpdateRole = asyncHandler(async (req: Request, res: Response) => {
  if (req.user!.role !== 'super-admin') {
    throw new ApiError(403, 'Only a super-admin can change user roles.');
  }
  const body = roleSchema.parse(req.body);
  if (req.params.id === req.user!.id && body.role !== 'super-admin') {
    throw new ApiError(400, 'You cannot demote yourself. Ask another super-admin.');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  const fromRole = user.role;
  user.role = body.role;
  await user.save();
  await audit({ actorId: req.user!.id, actorEmail: req.user!.email, action: 'admin.user.role', entity: 'User', entityId: String(user._id), details: { fromRole, toRole: body.role }, ip: req.ip });
  await notifyUser({
    userId: String(user._id), type: 'role-update', title: 'Your role was updated',
    message: `Your RainRoute role is now "${body.role}".`,
  });
  ok(res, { user: publicUser(user) });
});

export const adminListOfficers = asyncHandler(async (_req: Request, res: Response) => {
  const officers = await User.find({ role: { $in: ['field-officer', 'admin', 'super-admin'] }, isActive: true })
    .select('name email area phone role').lean();
  const workload = await Assignment.aggregate([
    { $match: { status: { $in: ['assigned', 'accepted', 'in-progress'] } } },
    { $group: { _id: '$officer', openAssignments: { $sum: 1 } } },
  ]);
  const byOfficer = Object.fromEntries(workload.map((w) => [String(w._id), w.openAssignments]));
  ok(res, { officers: officers.map((o) => ({ ...o, openAssignments: byOfficer[String(o._id)] || 0 })) });
});

export const adminAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit, skip } = pagination(req);
  const [logs, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate('actor', 'name email role').lean(),
    AuditLog.countDocuments(),
  ]);
  ok(res, { logs }, 200, pageMeta(total, page, limit));
});

export const adminAnalytics = asyncHandler(async (_req: Request, res: Response) => {
  const [overview, byStatusRows, workloadRows] = await Promise.all([
    getOverview(),
    Report.aggregate([{ $group: { _id: '$status', value: { $sum: 1 } } }, { $sort: { value: -1 } }]),
    Assignment.aggregate([
      { $group: { _id: { officer: '$officer', status: '$status' }, count: { $sum: 1 } } },
    ]),
  ]);
  const officerIds = [...new Set(workloadRows.map((w) => String(w._id.officer)))];
  const officers = await User.find({ _id: { $in: officerIds } }).select('name email').lean();
  const nameById = Object.fromEntries(officers.map((o) => [String(o._id), o.name]));
  const workloadMap = new Map<string, Record<string, unknown>>();
  for (const row of workloadRows) {
    const id = String(row._id.officer);
    if (!workloadMap.has(id)) workloadMap.set(id, { officerId: id, name: nameById[id] || 'Unknown', assigned: 0, accepted: 0, inProgress: 0, completed: 0, total: 0 });
    const entry = workloadMap.get(id)!;
    const key = row._id.status === 'in-progress' ? 'inProgress' : row._id.status;
    entry[key] = row.count;
    entry.total = (entry.total as number) + row.count;
  }
  ok(res, {
    ...overview,
    byStatus: byStatusRows.map((r) => ({ name: String(r._id), value: r.value })),
    officerWorkload: [...workloadMap.values()],
  });
});
