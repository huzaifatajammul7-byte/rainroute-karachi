/**
 * Shared domain types for RainRoute Karachi.
 * Reference copy — client/src/types and server models mirror these shapes.
 */

export type Role = 'citizen' | 'volunteer' | 'field-officer' | 'admin' | 'super-admin';

export type Category =
  | 'waterlogging'
  | 'flooded-road'
  | 'blocked-drain'
  | 'overflowing-manhole'
  | 'sewerage-overflow'
  | 'damaged-drainage'
  | 'water-supply'
  | 'other';

export type Severity = 'low' | 'moderate' | 'high' | 'critical';

export type ReportStatus =
  | 'pending'
  | 'verified'
  | 'assigned'
  | 'in-progress'
  | 'resolved'
  | 'rejected'
  | 'duplicate'
  | 'outdated';

export type VerificationDecision = 'confirm' | 'gone' | 'flag';

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [lng, lat]
}

export interface Report {
  _id: string;
  trackingId: string;
  title: string;
  description: string;
  category: Category;
  severity: Severity;
  status: ReportStatus;
  location: GeoPoint;
  address: string;
  area: string;
  imageUrl?: string;
  roadCondition?: string;
  verificationCount: number;
  goneCount: number;
  flagCount: number;
  simulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AiAnalysis {
  category: Category;
  severity: Severity;
  summary: string;
  confidence: number; // 0..1
  observations: string[];
  safetyNote: string;
  source: 'gemini' | 'fallback';
}

export interface PlannedRoute {
  id: string;
  distanceKm: number;
  durationMin: number;
  riskScore: number; // 0..100, transparent hazard score — never a safety guarantee
  riskLevel: 'low' | 'moderate' | 'high' | 'severe' | 'unknown';
  explanation: string[];
  geometry: [number, number][]; // [lng, lat][]
}
