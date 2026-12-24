import { Request, Response } from 'express';
import { Report } from '../models/Report';
import { ApiError, asyncHandler, ok } from '../utils/http';
import { routePlanSchema } from '../validators/schemas';
import { distanceToLineMeters, inKarachiBounds } from '../utils/geo';

const PROFILES: Record<string, string> = {
  driving: 'driving',
  motorcycle: 'driving',
  walking: 'foot',
  cycling: 'bike',
};

const SEVERITY_WEIGHT: Record<string, number> = { low: 6, moderate: 12, high: 22, critical: 34 };
const STATUS_WEIGHT: Record<string, number> = {
  pending: 0.6, verified: 1, assigned: 0.9, 'in-progress': 0.75,
};

interface OsrmRoute {
  distance: number;
  duration: number;
  geometry: { coordinates: number[][] };
}

export const planRoute = asyncHandler(async (req: Request, res: Response) => {
  const body = routePlanSchema.parse(req.body);
  const { start, destination, mode } = body;
  for (const [label, point] of [['start', start], ['destination', destination]] as const) {
    if (!inKarachiBounds(point.lat, point.lng)) {
      throw new ApiError(
        400,
        `${label} coordinates (${point.lat}, ${point.lng}) are outside the Karachi service area (lat 24.7–25.4, lng 66.8–67.6). RainRoute Karachi currently covers Karachi only.`,
      );
    }
  }

  const profile = PROFILES[mode];
  const url =
    `https://router.project-osrm.org/route/v1/${profile}/` +
    `${start.lng},${start.lat};${destination.lng},${destination.lat}` +
    `?overview=full&geometries=geojson&alternatives=true`;

  let osrm: { code?: string; routes?: OsrmRoute[]; message?: string };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(url, {
      headers: { 'User-Agent': 'RainRouteKarachi/1.0 (hackathon prototype)' },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
    if (!response.ok) throw new Error(`OSRM HTTP ${response.status}`);
    osrm = (await response.json()) as typeof osrm;
  } catch (err) {
    throw new ApiError(
      502,
      `Routing service (OSRM/OpenStreetMap) is unavailable right now (${(err as Error).message}). No route was invented — please retry shortly.`,
    );
  }
  if (osrm.code !== 'Ok' || !osrm.routes?.length) {
    throw new ApiError(502, `Routing service could not find a route (${osrm.code || 'no routes'}). No route was invented.`);
  }

  const activeReports = await Report.find({
    status: { $nin: ['resolved', 'rejected', 'duplicate'] },
  })
    .select('trackingId title category severity status area address location verificationCount goneCount simulated createdAt')
    .lean();

  const now = Date.now();
  const routes = osrm.routes.map((route, index) => {
    const coords = route.geometry.coordinates;
    const hazards = activeReports
      .map((r) => {
        const [lng, lat] = r.location.coordinates;
        const distanceMeters = Math.round(distanceToLineMeters(lat, lng, coords));
        return { report: r, distanceMeters };
      })
      .filter((h) => h.distanceMeters <= 250)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    let raw = 0;
    const explanations: string[] = [];
    for (const { report: r, distanceMeters } of hazards) {
      const ageHours = (now - new Date(r.createdAt).getTime()) / 3600000;
      const recency = ageHours <= 6 ? 1 : ageHours <= 24 ? 0.85 : ageHours <= 72 ? 0.6 : 0.4;
      const proximity = distanceMeters <= 50 ? 1 : distanceMeters <= 120 ? 0.8 : 0.55;
      const verificationBoost = 1 + Math.min(0.3, (r.verificationCount || 0) * 0.05);
      const goneDiscount = (r.goneCount || 0) >= 2 ? 0.5 : 1;
      raw += (SEVERITY_WEIGHT[r.severity] || 10) *
        (STATUS_WEIGHT[r.status] ?? 0.7) * recency * proximity * verificationBoost * goneDiscount;
    }
    const riskScore = Math.min(100, Math.round(raw));
    const riskLevel = hazards.length === 0
      ? 'unknown'
      : riskScore >= 65 ? 'severe' : riskScore >= 40 ? 'high' : riskScore >= 18 ? 'moderate' : 'low';

    if (hazards.length === 0) {
      explanations.push(
        'No reported hazards were found within 250m of this route. That does NOT mean the route is safe — unreported or new flooding may exist.',
      );
    } else {
      const critical = hazards.filter((h) => h.report.severity === 'critical').length;
      const verified = hazards.filter((h) => h.report.status !== 'pending').length;
      explanations.push(
        `${hazards.length} reported hazard(s) within 250m of this route (${verified} verified/assigned/in-progress, ${critical} critical severity).`,
      );
      const nearest = hazards[0];
      explanations.push(
        `Nearest: "${nearest.report.title}" (${nearest.report.area}, ${nearest.report.severity}, ${nearest.report.status}) about ${nearest.distanceMeters}m from the route.`,
      );
      explanations.push('Risk score is transparent: severity × status × recency × proximity, boosted by community confirmations, capped at 100.');
    }

    return {
      id: `route-${index + 1}`,
      distanceKm: Math.round((route.distance / 1000) * 100) / 100,
      durationMin: Math.round(route.duration / 60),
      riskScore,
      riskLevel,
      explanation: explanations.join(' '),
      hazards: hazards.map(({ report: r, distanceMeters }) => ({
        id: String(r._id),
        trackingId: r.trackingId,
        title: r.title,
        category: r.category,
        severity: r.severity,
        status: r.status,
        area: r.area,
        address: r.address,
        lat: r.location.coordinates[1],
        lng: r.location.coordinates[0],
        verificationCount: r.verificationCount,
        simulated: r.simulated,
        distanceMeters,
        createdAt: r.createdAt,
      })),
      geometry: coords,
    };
  });

  // Present lowest-risk first, but keep original ids stable.
  routes.sort((a, b) => a.riskScore - b.riskScore || a.durationMin - b.durationMin);

  ok(res, {
    routes,
    disclaimer:
      'RainRoute never declares a route safe. Scores reflect reported hazards only; absence of reports is not evidence of safety. Check live reports and use judgement, especially at underpasses.',
    provider: 'OSRM/OpenStreetMap',
    mode,
  });
});
