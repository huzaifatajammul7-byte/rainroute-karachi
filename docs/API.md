# API Reference — RainRoute Karachi

Base URL: `/api/v1` · Responses: `{ success: true, data }` or `{ success: false, message, errors? }`
Auth: `Authorization: Bearer <JWT>` (also set as httpOnly cookie on login/register).

## Public (no login)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Status, DB, AI/Cloudinary configured flags |
| GET | `/reports` 🔒 | List/filter reports (`category, severity, status, area, search, page, limit, sort`; `mine=true` requires auth) |
| GET | `/reports/nearby?lat&lng&radiusKm` | Reports near a point (2dsphere) |
| GET | `/reports/:id` 🔒 | Report by Mongo ID or tracking ID |
| GET | `/analytics/overview` 🔒 | Totals, by category/severity/area, 14-day trend, avg resolution |
| GET | `/alerts` 🔒 | Active area alerts |
| GET | `/areas` 🔒 | Karachi areas with center coordinates |
| POST | `/routes/plan` 🔒 | `{start:{lat,lng}, destination:{lat,lng}, mode}` → OSRM routes + hazard risk score. Never claims a route is safe; 502 if routing provider fails. |

## Access model

The platform is **login-gated**: only `GET /health`, `POST /auth/register` and
`POST /auth/login` are public. Reports, analytics, alerts, areas, route
planning, AI and everything else require a Bearer JWT (401 otherwise).
Guests see the landing/how-it-works pages only.

🔒 = login required (Bearer JWT), like everything below.

## Auth & citizen

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create citizen account (role cannot be self-assigned) |
| POST | `/auth/login` | Login → `{user, token}` |
| GET | `/auth/me` | Current user |
| PATCH | `/users/me` | Update name/phone/area |
| POST | `/reports` | Create report (multipart, optional `image`; `lat/lng` or GeoJSON `location`; optional `aiAnalysis` JSON) |
| PATCH / DELETE | `/reports/:id` | Owner or admin only |
| POST | `/reports/:id/verify` | `{decision: confirm\|gone\|flag, note?}` — one vote per user, changeable |
| POST | `/ai/analyze` | Multipart image + description → structured category/severity/summary/duplicates (`source: gemini\|fallback`) |
| POST | `/uploads` | Upload evidence image → `{url, provider}` |
| GET / POST / DELETE | `/users/me/saved-routes[/:id]` | Saved routes |
| GET | `/notifications` | My notifications |
| PATCH | `/notifications/:id/read`, `/notifications/read-all` | Mark read |

## Admin (`admin`, `super-admin`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/reports` | All reports with filters |
| PATCH | `/admin/reports/:id/status` | Verify/reject/duplicate/resolve/etc. (status history + audit log) |
| POST | `/admin/reports/:id/assign` | `{officerId}` → assignment + officer notification |
| GET | `/admin/users`, `/admin/officers` | User & officer lists |
| PATCH | `/admin/users/:id/role` | Super-admin only; self-demotion blocked |
| GET | `/admin/analytics` | Overview + by-status + officer workload |
| GET | `/admin/audit-logs` | Audit trail |
| POST | `/alerts` | Publish area alert |
| GET | `/ai/daily-summary` | AI/data-driven daily operations summary |

## Field officer (`field-officer`, admin)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/officer/assignments` | My assignments (populated report); `?history=true` for completed |
| PATCH | `/officer/assignments/:id` | `{action: accept\|start\|complete, notes?, evidenceUrl?}` — completion awaits admin verification before the report is resolved |

## Real-time (Socket.IO)

Public events: `report:new`, `report:updated`, `verification:updated`, `alert:new`.
Private (authenticated `user:<id>` room): `notification:new`, `assignment:updated`.
Connect with `auth: { token }` in the handshake for private events.
