# 🌧️ RAINROUTE KARACHI

**Know the danger before you reach it.**

An AI-powered civic-tech platform that helps Karachi residents identify waterlogged roads, blocked drains, overflowing manholes and flooding hazards through community reporting, AI-assisted analysis, a live city map and hazard-aware route planning.

**Track:** Water and Rain

## What it does

- **Report hazards** — citizens submit waterlogging, flooded roads, blocked drains, sewerage overflow and more, with photo evidence and GPS/map-picked location. Every report gets a tracking ID (e.g. `RRK-2026-000123`).
- **Live Karachi map** — Leaflet/OpenStreetMap with severity-colored markers, filters, area search and hazard-density view. Unknown areas are never shown as "safe".
- **Community verification** — confirm, mark as gone, or flag a report. One vote per user per report, fully transparent counts.
- **AI intelligence (Gemini, backend-only)** — photo analysis, category/severity suggestions, Roman Urdu → clear English summaries, duplicate detection, daily admin summary. AI never declares a road safe or a report verified; humans and evidence decide. If Gemini is unavailable, reporting still works with a clearly labeled fallback analysis.
- **Safe-route intelligence** — OSRM/OpenStreetMap routing checked against active reported hazards, with a transparent 0–100 risk score and a plain-language explanation. A route is never claimed "safe" — only "no reported hazards found".
- **Operations** — admin dashboard (verification queue, assignments, alerts, analytics, audit logs) and a field-officer workflow (accept → inspect → complete, admin verifies closure).
- **Real-time** — Socket.IO pushes new reports, status changes, verifications, alerts and personal notifications live.

## Stack

| Layer | Tech |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS, Framer Motion, React Router, TanStack Query, React Hook Form + Zod, Lucide, Leaflet, Recharts |
| Backend | Node.js, Express, TypeScript, MongoDB + Mongoose, Socket.IO, JWT, Zod, Multer |
| Integrations | Google Gemini API, Cloudinary (optional), OpenStreetMap + OSRM |
| Deployment | Vercel (frontend + backend serverless), MongoDB Atlas |

## Quick start (local demo)

No external accounts needed for the demo: without `MONGODB_URI`, the backend runs a persistent local MongoDB on your computer (`server/data/db`) and seeds clearly labeled **simulated** Karachi incidents plus demo users once. Your reports survive restarts; no external account needed.

```bash
# terminal 1 — backend on http://localhost:5000
cd server
npm install
npm run dev

# terminal 2 — frontend on http://localhost:5173
cd client
npm install
npm run dev
```

Open http://localhost:5173 and use a demo login (quick-fill buttons are on the login page):

| Role | Email | Password |
|---|---|---|
| Citizen | citizen@rainroute.pk | RainRoute123! |
| Volunteer | volunteer@rainroute.pk | RainRoute123! |
| Field Officer | officer@rainroute.pk | RainRoute123! |
| Admin | admin@rainroute.pk | RainRoute123! |
| Super Admin | super@rainroute.pk | RainRoute123! |

> ⚠️ Change/remove demo accounts before any real deployment. Simulated reports are always labeled in the UI and must never be presented as real incidents.

## Production configuration

Copy `server/.env.example` → `server/.env` and `client/.env.example` → `client/.env`:

- `MONGODB_URI` — MongoDB Atlas connection string (**required in production**; the server refuses to start without it when `NODE_ENV=production`)
- `JWT_SECRET` — long random string
- `GEMINI_API_KEY` — enables real Gemini analysis (optional; honest fallback otherwise)
- `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` — enables cloud image storage (optional; local disk otherwise — note serverless disk is ephemeral)
- `CLIENT_URL` — deployed frontend origin for CORS/sockets
- `VITE_API_URL` (client) — deployed backend API, e.g. `https://rainroute-karachi-api.vercel.app/api/v1`

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step Vercel + Atlas deployment, and [docs/API.md](docs/API.md) for the API reference.

## Project structure

```
rainroute-karachi/
├── client/    React + Vite frontend (public site, citizen/admin/officer dashboards)
├── server/    Express + Mongoose API (/api/v1), Socket.IO, Gemini service, seed
├── shared/    Shared TypeScript types/constants reference
└── docs/      API + deployment documentation
```

## Safety & honesty principles

1. AI assists; it never verifies an incident or declares a road safe.
2. Absence of reports ≠ safe. Unknown areas are labeled unknown.
3. Simulated/demo data is always labeled.
4. If routing or AI services fail, the app says so instead of inventing results.
5. Role permissions are enforced on the backend, not just hidden in the UI.

## License

Hackathon prototype — built for Karachi. 🌧️
