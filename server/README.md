# RainRoute Karachi — Server

**Know the danger before you reach it.** Backend API for the RainRoute Karachi
civic waterlogging/flooding platform (Track: Water and Rain).

Node.js + Express + TypeScript + MongoDB (Mongoose) + Socket.IO + JWT + Zod.

## Quick start

```bash
cd server
npm install
cp .env.example .env   # optional for demo
npm run dev            # http://localhost:5000  (health: /api/v1/health)
```

**No MongoDB handy?** Leave `MONGODB_URI` empty in development: the server
boots an in-memory MongoDB (`mongodb-memory-server`), auto-seeds clearly
labeled **simulated** demo data, and logs that it is a demo DB. Data resets on
restart. In production (`NODE_ENV=production`) `MONGODB_URI` is required and
the server refuses to start without it.

Scripts: `dev` (tsx watch), `build` (tsc), `start` (node dist), `seed`,
`typecheck`.

## Demo accounts (simulated data, password for all: `RainRoute123!`)

| Role | Email |
|---|---|
| Citizen | citizen@rainroute.pk |
| Volunteer | volunteer@rainroute.pk |
| Field Officer | officer@rainroute.pk |
| Admin | admin@rainroute.pk |
| Super Admin | super@rainroute.pk |

Seeded: 8 Karachi areas, ~14 simulated reports (`simulated: true`, placeholder
evidence images labeled “SIMULATED DEMO EVIDENCE”), alerts, verifications,
assignments, notifications, status history. Simulated reports are never
presented as real verified incidents.

## Environment

See `.env.example`: `PORT` (default 5000), `MONGODB_URI`, `JWT_SECRET`,
`CLIENT_URL`/`CLIENT_URLS`, `PUBLIC_BASE_URL`, `GEMINI_API_KEY`,
`GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `CLOUDINARY_*`, `SEED_DEMO`.

- **Gemini** is called server-side only. Without a key (or on any failure) AI
  endpoints return an honest keyword/heuristic fallback (`source: "fallback"`),
  including Roman Urdu hints (pani, gatar, nala, band, bhara…). AI never
  declares a road safe or a report verified.
- **Cloudinary** is used when all `CLOUDINARY_*` vars are set; otherwise images
  are stored on local disk and served at `/uploads/...`.

## API (base `/api/v1`)

Responses: `{ success: true, data, meta? }` / `{ success: false, message, errors? }`.
Auth: `Authorization: Bearer <JWT>` (also set as httpOnly `token` cookie).
Password hashes are never returned. Roles: `citizen | volunteer |
field-officer | admin | super-admin`, enforced by backend middleware.

| Method & path | Auth | Notes |
|---|---|---|
| `GET /health` | public | `{status, db, aiConfigured, cloudinaryConfigured, time}` |
| `POST /auth/register` | public | Citizen only; client role is ignored |
| `POST /auth/login` / `POST /auth/logout` | public | Returns `{user, token}` |
| `GET /auth/me` | auth | |
| `PATCH /users/me` | auth | name, phone, area, avatarUrl |
| `GET /users/me/stats` | auth | Personal report counts |
| `GET/POST /users/me/saved-routes`, `DELETE /users/me/saved-routes/:id` | auth | |
| `GET /reports?category&severity&status&area&search&simulated&mine&page&limit&sort` | public | Reporter name/area only |
| `GET /reports/nearby?lat&lng&radiusKm` | public | 2dsphere `$near` |
| `GET /reports/:id` | public | Mongo id or trackingId; includes history + verifications |
| `POST /reports` | auth | Multipart, optional `image`; fields title, description, category, severity, roadCondition, address, area, lat, lng |
| `PATCH /reports/:id`, `DELETE /reports/:id` | owner/admin | |
| `POST /reports/:id/verify` | auth | `{decision: confirm\|gone\|flag, note?, evidenceUrl?}`; one vote per user, changing vote recounts |
| `GET /analytics/overview` | public | Totals, byCategory/Severity/Area, 14-day trend, avg resolution |
| `GET /alerts`, `POST /alerts` | public / admin | |
| `GET /areas` | public | Seeded Karachi areas + centers + active hazards |
| `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | auth | |
| `POST /uploads` | auth | Multipart `image` (≤5MB) → `{url, provider}` |
| `POST /ai/analyze` | auth | Optional image + title/description/area/lat/lng → structured analysis + duplicate candidates |
| `GET /ai/daily-summary` | admin | Gemini or data-driven fallback |
| `POST /routes/plan` | public | OSRM routes + hazard risk score (see below) |
| `GET /admin/reports` | admin | All filters |
| `PATCH /admin/reports/:id/status` | admin | `{status, note?}` |
| `POST /admin/reports/:id/assign` | admin | `{officerId, note?}` |
| `GET /admin/users`, `PATCH /admin/users/:id/role` | admin / super-admin | Self-demotion blocked |
| `GET /admin/officers`, `GET /admin/audit-logs`, `GET /admin/analytics` | admin | |
| `GET /officer/assignments?history=true` | officer/admin | |
| `PATCH /officer/assignments/:id` | officer/admin | `{action: accept\|start\|complete, notes?, evidenceUrl?}` — completion awaits admin verification before `resolved` |

Categories: `waterlogging, flooded-road, blocked-drain, overflowing-manhole,
sewerage-overflow, damaged-drainage, water-supply, other`.
Severity: `low | moderate | high | critical`.
Status: `pending | verified | assigned | in-progress | resolved | rejected |
duplicate | outdated`. Tracking IDs look like `RRK-2026-AB12CD`.

### Safe-route intelligence

`POST /routes/plan {start:{lat,lng,label?}, destination:{lat,lng,label?},
mode: driving|walking|cycling|motorcycle}` uses the OSRM public router
(OpenStreetMap). Each alternative is checked against active reports within
~250m of its geometry; a transparent risk score (severity × status × recency
× proximity, boosted by confirmations) and explanation are returned with the
hazards found. **A route is never declared safe** — with no hazards found the
response says so explicitly (`riskLevel: "unknown"`). Coordinates must be in
the Karachi bounds (lat 24.7–25.4, lng 66.8–67.6). If OSRM fails, the API
returns `502` rather than inventing a route.

### Real-time (Socket.IO)

Optional handshake auth: `io(url, { auth: { token } })`. Public events:
`report:new`, `report:updated`, `verification:updated`, `alert:new`.
Private events go only to the `user:<id>` room: `notification:new`,
`assignment:updated`.

## Project layout

```
src/
  config/      env, database (Atlas or in-memory demo)
  models/      User, Report, Verification, Assignment, Notification,
               Alert, StatusHistory, AuditLog, Area
  controllers/ auth, users, reports, misc, admin, officer, routesPlan
  routes/      all /api/v1 routes + rate limits
  middleware/  auth/RBAC, errors, uploads
  services/    ai (Gemini + fallback), analytics, seed, notify, uploads
  sockets/     Socket.IO init + emitters
  validators/  Zod schemas
  utils/       http helpers, geo math, constants
  jobs/        stale-report → outdated sweep
  app.ts       Express app factory (exported for tests)
  index.ts     bootstrap (DB + HTTP + sockets)
  seed.ts      standalone seed script
public/placeholders/  labeled simulated-evidence SVGs
```

## Deployment notes

- Backend (Render): build `npm run build`, start `npm start`, set
  `NODE_ENV=production`, `MONGODB_URI` (Atlas), `JWT_SECRET`, `CLIENT_URL`,
  `PUBLIC_BASE_URL`, optional `GEMINI_API_KEY` / `CLOUDINARY_*`.
- Note: local-disk uploads do not persist on ephemeral hosts — configure
  Cloudinary for production image storage.
