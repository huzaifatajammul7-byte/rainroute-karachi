export const haversineMeters = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

/** Distance (m) from point P to segment AB, using a local equirectangular projection. */
export const pointToSegmentMeters = (
  pLat: number, pLng: number,
  aLat: number, aLng: number,
  bLat: number, bLng: number,
): number => {
  const kx = 111320 * Math.cos((pLat * Math.PI) / 180);
  const ky = 110540;
  const px = pLng * kx, py = pLat * ky;
  const ax = aLng * kx, ay = aLat * ky;
  const bx = bLng * kx, by = bLat * ky;
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
};

/** Min distance (m) from a point to a GeoJSON LineString coordinate list ([lng,lat][]). */
export const distanceToLineMeters = (lat: number, lng: number, coords: number[][]): number => {
  if (!coords.length) return Infinity;
  if (coords.length === 1) return haversineMeters(lat, lng, coords[0][1], coords[0][0]);
  let min = Infinity;
  // Sample segments; skip segments whose bbox is far away for speed on long routes.
  for (let i = 0; i < coords.length - 1; i++) {
    const [aLng, aLat] = coords[i];
    const [bLng, bLat] = coords[i + 1];
    if (Math.abs(aLat - lat) > 0.02 && Math.abs(bLat - lat) > 0.02) continue;
    if (Math.abs(aLng - lng) > 0.02 && Math.abs(bLng - lng) > 0.02) continue;
    const d = pointToSegmentMeters(lat, lng, aLat, aLng, bLat, bLng);
    if (d < min) min = d;
    if (min < 5) break;
  }
  return min;
};

export const KARACHI_BOUNDS = { minLat: 24.7, maxLat: 25.4, minLng: 66.8, maxLng: 67.6 };
export const inKarachiBounds = (lat: number, lng: number) =>
  lat >= KARACHI_BOUNDS.minLat && lat <= KARACHI_BOUNDS.maxLat &&
  lng >= KARACHI_BOUNDS.minLng && lng <= KARACHI_BOUNDS.maxLng;
