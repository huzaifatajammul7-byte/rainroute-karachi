export const ROLES = ['citizen', 'volunteer', 'field-officer', 'admin', 'super-admin'] as const;
export type Role = (typeof ROLES)[number];

export const CATEGORIES = [
  'waterlogging', 'flooded-road', 'blocked-drain', 'overflowing-manhole',
  'sewerage-overflow', 'damaged-drainage', 'water-supply', 'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SEVERITIES = ['low', 'moderate', 'high', 'critical'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const REPORT_STATUSES = [
  'pending', 'verified', 'assigned', 'in-progress', 'resolved', 'rejected', 'duplicate', 'outdated',
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const ROAD_CONDITIONS = ['passable', 'slow', 'difficult', 'impassable', 'unknown'] as const;
export type RoadCondition = (typeof ROAD_CONDITIONS)[number];

export const ACTIVE_STATUSES: ReportStatus[] = ['pending', 'verified', 'assigned', 'in-progress'];
