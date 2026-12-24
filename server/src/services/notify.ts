import mongoose from 'mongoose';
import { AuditLog, Notification, StatusHistory } from '../models/others';
import { emitToUser } from '../sockets';

export const notifyUser = async (opts: {
  userId: string;
  type: string;
  title: string;
  message: string;
  reportId?: string;
}) => {
  if (!mongoose.isValidObjectId(opts.userId)) return null;
  const notification = await Notification.create({
    user: opts.userId,
    type: opts.type,
    title: opts.title,
    message: opts.message,
    report: opts.reportId && mongoose.isValidObjectId(opts.reportId) ? opts.reportId : undefined,
  });
  emitToUser(opts.userId, 'notification:new', notification.toJSON());
  return notification;
};

export const recordStatus = async (opts: {
  reportId: string;
  fromStatus?: string;
  toStatus: string;
  changedBy?: string;
  note?: string;
}) => {
  await StatusHistory.create({
    report: opts.reportId,
    fromStatus: opts.fromStatus,
    toStatus: opts.toStatus,
    changedBy: opts.changedBy && mongoose.isValidObjectId(opts.changedBy) ? opts.changedBy : undefined,
    note: opts.note,
  }).catch((e) => console.error('[RainRoute] status history failed', e));
};

export const audit = async (opts: {
  actorId?: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ip?: string;
}) => {
  await AuditLog.create({
    actor: opts.actorId && mongoose.isValidObjectId(opts.actorId) ? opts.actorId : undefined,
    actorEmail: opts.actorEmail,
    action: opts.action,
    entity: opts.entity,
    entityId: opts.entityId,
    details: opts.details,
    ip: opts.ip,
  }).catch((e) => console.error('[RainRoute] audit failed', e));
};
