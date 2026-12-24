import { Report } from '../models/Report';
import { recordStatus } from '../services/notify';
import { emitPublic } from '../sockets';

/**
 * Marks stale pending reports (>72h without confirmation) as outdated.
 * Unknown/stale data must never look freshly verified.
 */
export const markOutdatedReports = async () => {
  const cutoff = new Date(Date.now() - 72 * 3600 * 1000);
  const stale = await Report.find({
    status: 'pending',
    verificationCount: { $lt: 1 },
    createdAt: { $lt: cutoff },
    simulated: false,
  }).limit(100);
  for (const report of stale) {
    report.status = 'outdated';
    await report.save();
    await recordStatus({
      reportId: String(report._id), fromStatus: 'pending', toStatus: 'outdated',
      note: 'Automatically marked outdated: no community confirmation within 72 hours.',
    });
    emitPublic('report:updated', { report });
  }
  return stale.length;
};

export const startOutdatedJob = () => {
  const timer = setInterval(() => {
    markOutdatedReports().catch((e) => console.error('[RainRoute] outdated job failed', e));
  }, 60 * 60 * 1000);
  timer.unref?.();
  return timer;
};
