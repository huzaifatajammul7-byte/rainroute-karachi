import { Report } from '../models/Report';
import { ACTIVE_STATUSES } from '../utils/constants';

const groupCount = async (field: string) => {
  const rows = await Report.aggregate([
    { $group: { _id: `$${field}`, value: { $sum: 1 } } },
    { $sort: { value: -1 } },
  ]);
  return rows.map((r) => ({ name: String(r._id ?? 'unknown'), value: r.value as number }));
};

export const getOverview = async () => {
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000);
  const [
    totalReports, verifiedIncidents, activeHazards, resolvedIncidents, simulatedReports,
    byCategory, bySeverity, byArea, trendRows, resolvedRows,
  ] = await Promise.all([
    Report.countDocuments(),
    Report.countDocuments({ status: { $in: ['verified', 'assigned', 'in-progress', 'resolved'] } }),
    Report.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
    Report.countDocuments({ status: 'resolved' }),
    Report.countDocuments({ simulated: true }),
    groupCount('category'),
    groupCount('severity'),
    groupCount('area'),
    Report.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          reports: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Report.find({ status: 'resolved', resolvedAt: { $exists: true } })
      .select('createdAt resolvedAt').lean(),
  ]);

  // Fill missing days in the 14-day trend so charts are continuous.
  const trendMap = new Map(trendRows.map((r) => [r._id as string, r]));
  const trend: { date: string; reports: number; resolved: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 3600 * 1000);
    const key = d.toISOString().slice(0, 10);
    const row = trendMap.get(key);
    trend.push({ date: key, reports: row?.reports ?? 0, resolved: row?.resolved ?? 0 });
  }

  const avgResolutionHours = resolvedRows.length
    ? Math.round(
        (resolvedRows.reduce(
          (sum, r) => sum + (new Date(r.resolvedAt as Date).getTime() - new Date(r.createdAt).getTime()) / 3600000,
          0,
        ) / resolvedRows.length) * 10,
      ) / 10
    : 0;

  return {
    totalReports,
    verifiedIncidents,
    activeHazards,
    resolvedIncidents,
    byCategory,
    bySeverity,
    byArea,
    trend,
    avgResolutionHours,
    simulatedReports,
  };
};
