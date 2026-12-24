import { z } from 'zod';
import { env } from '../config/env';
import { CATEGORIES, SEVERITIES } from '../utils/constants';
import { haversineMeters } from '../utils/geo';
import { Report } from '../models/Report';

export interface DuplicateCandidate {
  id: string;
  trackingId: string;
  title: string;
  distanceMeters: number;
  similarity: number;
}

export interface AiAnalysisResult {
  category: string;
  severity: string;
  summary: string;
  confidence: number;
  observations: string[];
  safetyNote: string;
  duplicateCandidates: DuplicateCandidate[];
  source: 'gemini' | 'fallback';
}

const aiOutputSchema = z.object({
  category: z.enum(CATEGORIES),
  severity: z.enum(SEVERITIES),
  summary: z.string().min(4).max(600),
  confidence: z.number().min(0).max(1),
  observations: z.array(z.string().max(300)).max(8).default([]),
  safetyNote: z.string().min(4).max(400),
});

const SAFETY_NOTE =
  'AI analysis is advisory only. It cannot declare a road safe or a report verified — community evidence and admin review decide final status. Avoid driving through standing water of unknown depth.';

interface KeywordRule { category: string; words: string[] }
const RULES: KeywordRule[] = [
  { category: 'overflowing-manhole', words: ['manhole', 'gatar', 'gutter', 'drain cover', 'khulla gatar'] },
  { category: 'sewerage-overflow', words: ['sewer', 'sewerage', 'ganda pani', 'badbu', 'sewage', 'gatar ka pani'] },
  { category: 'blocked-drain', words: ['blocked drain', 'nala band', 'nalay band', 'drain band', 'band nala', 'choked', 'nala', 'nalay'] },
  { category: 'flooded-road', words: ['flooded', 'sailab', 'road band', 'rasta band', 'gaari phansi', 'car stuck', 'doob', 'impassable', 'band hai'] },
  { category: 'water-supply', words: ['water supply', 'pani nahi aa raha', 'pani nahi araha', 'no water', 'pipeline', 'leakage', 'pipe leak', 'burst pipe'] },
  { category: 'damaged-drainage', words: ['damaged drain', 'toota', 'broken drain', 'khadda', 'collapsed', 'drain damage'] },
  { category: 'waterlogging', words: ['waterlogging', 'pani bhara', 'pani khara', 'standing water', 'pani jama', 'bhara hua', 'barish ka pani', 'pani'] },
];

export const heuristicAnalysis = (title: string, description: string, hasImage: boolean): Omit<AiAnalysisResult, 'duplicateCandidates' | 'source'> => {
  const text = `${title} ${description}`.toLowerCase();
  let category = 'other';
  let matched = 0;
  for (const rule of RULES) {
    const hits = rule.words.filter((w) => text.includes(w)).length;
    if (hits > matched) { matched = hits; category = rule.category; }
  }
  const criticalWords = ['critical', 'danger', 'khatarnak', 'impassable', 'doob', 'phansi', 'stuck', 'current', 'bijli', 'electric'];
  const highWords = ['flooded', 'band', 'bhara', 'overflow', 'ghutno', 'knee', 'deep', 'gehra', 'sewerage', 'gatar'];
  const severity = criticalWords.some((w) => text.includes(w))
    ? 'critical'
    : highWords.some((w) => text.includes(w))
      ? 'high'
      : matched > 0 ? 'moderate' : 'low';

  const observations: string[] = [];
  if (matched > 0) observations.push(`Description keywords suggest category "${category}".`);
  else observations.push('No strong category keywords found; manual review recommended.');
  if (hasImage) observations.push('A photo was provided but Gemini vision is unavailable, so the image was not machine-analyzed.');
  if (/pani|gatar|nala|band|bhara|khadda/.test(text)) {
    observations.push('Roman Urdu terms detected (e.g. pani = water, gatar = manhole/sewer, nala = drain, band = blocked/closed, bhara = filled).');
  }

  const summaryBase = description.trim().replace(/\s+/g, ' ').slice(0, 240);
  return {
    category,
    severity,
    summary: summaryBase
      ? `Reported hazard (${category.replace(/-/g, ' ')}, suggested severity: ${severity}): ${summaryBase}`
      : `Reported hazard suggested as ${category.replace(/-/g, ' ')} with ${severity} severity.`,
    confidence: matched > 0 ? 0.55 : 0.3,
    observations,
    safetyNote: SAFETY_NOTE,
  };
};

export const findDuplicateCandidates = async (
  lat?: number, lng?: number, category?: string, description?: string,
): Promise<DuplicateCandidate[]> => {
  if (lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
  const nearby = await Report.find({
    status: { $nin: ['resolved', 'rejected', 'duplicate'] },
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: 500,
      },
    },
  }).limit(20).lean();

  const descWords = new Set((description || '').toLowerCase().split(/\W+/).filter((w) => w.length > 3));
  return nearby
    .map((r) => {
      const [rLng, rLat] = r.location.coordinates;
      const distanceMeters = Math.round(haversineMeters(lat, lng, rLat, rLng));
      const rWords = new Set(`${r.title} ${r.description}`.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
      const overlap = [...descWords].filter((w) => rWords.has(w)).length;
      const textSim = descWords.size ? overlap / descWords.size : 0;
      const similarity = Math.round(
        Math.min(1, (r.category === category ? 0.45 : 0.1) + textSim * 0.35 + Math.max(0, 1 - distanceMeters / 500) * 0.2) * 100,
      ) / 100;
      return { id: String(r._id), trackingId: r.trackingId, title: r.title, distanceMeters, similarity };
    })
    .filter((c) => c.similarity >= 0.35)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);
};

const callGemini = async (prompt: string, image?: Express.Multer.File): Promise<string> => {
  const parts: Record<string, unknown>[] = [{ text: prompt }];
  if (image) {
    parts.push({ inline_data: { mime_type: image.mimetype, data: image.buffer.toString('base64') } });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.geminiApiKey },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
        signal: controller.signal,
      },
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (!text) throw new Error('Empty Gemini response');
    return text;
  } finally {
    clearTimeout(timer);
  }
};

export const analyzeIncident = async (input: {
  title?: string; description?: string; area?: string; lat?: number; lng?: number;
  image?: Express.Multer.File;
}): Promise<AiAnalysisResult> => {
  const title = input.title || '';
  const description = input.description || '';
  const fallback = heuristicAnalysis(title, description, Boolean(input.image));

  let core = fallback;
  let source: 'gemini' | 'fallback' = 'fallback';

  if (env.geminiApiKey) {
    try {
      const prompt = [
        'You are an assistant for RainRoute Karachi, a civic waterlogging/flooding reporting platform.',
        'Analyze this incident report (and photo if attached). Descriptions may be in English, Urdu, or Roman Urdu — summarize in clear English.',
        `Title: ${title || '(none)'}`,
        `Description: ${description || '(none)'}`,
        `Area: ${input.area || '(unknown)'}`,
        `Allowed categories: ${CATEGORIES.join(', ')}`,
        `Allowed severities: ${SEVERITIES.join(', ')}`,
        'Rules: Never declare a road safe. Never claim the incident is officially verified. Be honest about uncertainty.',
        'Reply with ONLY a JSON object: {"category": string, "severity": string, "summary": string, "confidence": number 0-1, "observations": string[], "safetyNote": string}',
      ].join('\n');
      const raw = await callGemini(prompt, input.image);
      const parsed = aiOutputSchema.parse(JSON.parse(raw.replace(/^```(?:json)?|```$/g, '').trim()));
      core = { ...parsed, safetyNote: `${parsed.safetyNote} ${SAFETY_NOTE}`.slice(0, 600) };
      source = 'gemini';
    } catch (err) {
      console.warn('[RainRoute] Gemini analysis failed, using heuristic fallback:', (err as Error).message);
    }
  }

  const duplicateCandidates = await findDuplicateCandidates(input.lat, input.lng, core.category, description)
    .catch(() => [] as DuplicateCandidate[]);

  return { ...core, duplicateCandidates, source };
};

export interface DailySummary {
  summary: string;
  hotspots: { area: string; reports: number; activeHazards: number }[];
  recommendations: string[];
  source: 'gemini' | 'fallback';
}

export const dailySummary = async (stats: {
  totalToday: number; activeHazards: number; critical: number;
  hotspots: { area: string; reports: number; activeHazards: number }[];
  byCategory: { name: string; value: number }[];
}): Promise<DailySummary> => {
  const fallbackRecs = [
    stats.critical > 0
      ? `Prioritize the ${stats.critical} critical-severity report(s) for field inspection.`
      : 'No critical reports right now; keep monitoring incoming reports.',
    stats.hotspots[0]
      ? `Focus drainage crews on ${stats.hotspots[0].area}, currently the top hotspot.`
      : 'No clear hotspot yet today.',
    'Publish area alerts for verified hazards and remind citizens that unreported areas are not automatically safe.',
  ];
  const fallback: DailySummary = {
    summary:
      `Today: ${stats.totalToday} new report(s), ${stats.activeHazards} active hazard(s), ${stats.critical} critical. ` +
      (stats.hotspots.length
        ? `Top areas: ${stats.hotspots.map((h) => `${h.area} (${h.reports})`).join(', ')}. `
        : '') +
      (stats.byCategory.length
        ? `Most common category: ${stats.byCategory[0].name} (${stats.byCategory[0].value}).`
        : 'No category data yet.'),
    hotspots: stats.hotspots,
    recommendations: fallbackRecs,
    source: 'fallback',
  };

  if (!env.geminiApiKey) return fallback;
  try {
    const prompt = [
      'You write a daily administrative summary for RainRoute Karachi (waterlogging/flooding reports).',
      `Data: ${JSON.stringify(stats)}`,
      'Never declare any road safe or any report officially verified.',
      'Reply with ONLY JSON: {"summary": string, "recommendations": string[]}',
    ].join('\n');
    const raw = await callGemini(prompt);
    const parsed = z.object({
      summary: z.string().min(10).max(1500),
      recommendations: z.array(z.string().max(400)).min(1).max(6),
    }).parse(JSON.parse(raw.replace(/^```(?:json)?|```$/g, '').trim()));
    return { summary: parsed.summary, hotspots: stats.hotspots, recommendations: parsed.recommendations, source: 'gemini' };
  } catch (err) {
    console.warn('[RainRoute] Gemini daily summary failed, using fallback:', (err as Error).message);
    return fallback;
  }
};
