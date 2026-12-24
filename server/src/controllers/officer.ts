import { Request, Response } from 'express';
import { Assignment } from '../models/others';
import { Report } from '../models/Report';
import { User } from '../models/User';
import { ApiError, asyncHandler, ok } from '../utils/http';
import { officerActionSchema } from '../validators/schemas';
import { audit, notifyUser, recordStatus } from '../services/notify';
import { emitPublic, emitToAdmins, emitToUser } from '../sockets';
import { isAdmin } from '../middleware/auth';

export const listAssignments = asyncHandler(async (req: Request, res: Response) => {
  const history = String(req.query.history || '') === 'true';
  const filter: Record<string, unknown> = {};
  // Officers see their own; admins may view all (or filter by officerId).
  if (isAdmin(req) && req.query.officerId) filter.officer = String(req.query.officerId);
  else if (!isAdmin(req) || req.query.mine === 'true') filter.officer = req.user!.id;
  if (history) filter.status = { $in: ['completed', 'cancelled'] };
  else if (req.query.status) filter.status = String(req.query.status);
  else filter.status = { $in: ['assigned', 'accepted', 'in-progress'] };

  const assignments = await Assignment.find(filter)
    .sort({ createdAt: -1 })
    .populate('report')
    .populate('officer', 'name area')
    .populate('assignedBy', 'name')
    .lean();
  ok(res, { assignments });
});

export const updateAssignment = asyncHandler(async (req: Request, res: Response) => {
  const body = officerActionSchema.parse(req.body);
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, 'Assignment not found.');
  if (!isAdmin(req) && String(assignment.officer) !== req.user!.id) {
    throw new ApiError(403, 'This assignment belongs to another officer.');
  }
  const report = await Report.findById(assignment.report);
  if (!report) throw new ApiError(404, 'Linked report not found.');
  const fromStatus = report.status;

  if (body.action === 'accept') {
    if (!['assigned'].includes(assignment.status)) throw new ApiError(400, `Cannot accept an assignment in status "${assignment.status}".`);
    assignment.status = 'accepted';
    assignment.acceptedAt = new Date();
  } else if (body.action === 'start') {
    if (!['assigned', 'accepted'].includes(assignment.status)) throw new ApiError(400, `Cannot start an assignment in status "${assignment.status}".`);
    assignment.status = 'in-progress';
    assignment.startedAt = new Date();
    report.status = 'in-progress';
  } else {
    // complete: assignment completed, report stays in-progress until admin verifies & resolves.
    if (!['accepted', 'in-progress'].includes(assignment.status)) throw new ApiError(400, `Cannot complete an assignment in status "${assignment.status}". Accept/start it first.`);
    assignment.status = 'completed';
    assignment.completedAt = new Date();
    report.status = 'in-progress';
    report.completionNote = body.notes || 'Field officer marked work completed; awaiting admin verification.';
  }
  if (body.notes) assignment.inspectionNotes = body.notes;
  if (body.evidenceUrl) {
    assignment.evidenceUrl = body.evidenceUrl;
    if (!report.imageUrl) report.imageUrl = body.evidenceUrl;
  }
  await assignment.save();
  await report.save();
  await report.populate('user', 'name area');

  if (report.status !== fromStatus) {
    await recordStatus({ reportId: String(report._id), fromStatus, toStatus: report.status, changedBy: req.user!.id, note: body.notes });
  } else if (body.action === 'complete') {
    await recordStatus({
      reportId: String(report._id), fromStatus, toStatus: report.status, changedBy: req.user!.id,
      note: `Officer marked work completed; awaiting admin verification. ${body.notes || ''}`.trim(),
    });
  }

  if (body.action === 'complete') {
    const admins = await User.find({ role: { $in: ['admin', 'super-admin'] }, isActive: true }).select('_id').lean();
    await Promise.all(admins.map((a) => notifyUser({
      userId: String(a._id), type: 'assignment-completed', title: 'Assignment completed — verify',
      message: `Officer completed ${report.trackingId}: ${report.title}. Please verify and mark resolved if confirmed.`,
      reportId: String(report._id),
    })));
    emitToAdmins('assignment:updated', { assignment, report });
  }
  emitToUser(String(assignment.officer), 'assignment:updated', { assignment, report });
  emitPublic('report:updated', { report });
  await audit({
    actorId: req.user!.id, actorEmail: req.user!.email, action: `officer.assignment.${body.action}`,
    entity: 'Assignment', entityId: String(assignment._id), details: { reportId: String(report._id) }, ip: req.ip,
  });
  ok(res, { assignment, report });
});
