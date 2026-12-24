# RainRoute Karachi — Client

Premium dark civic-tech frontend. **Tagline:** Know the danger before you reach it.

## Stack
React + Vite + TypeScript + Tailwind CSS + Framer Motion + React Router + TanStack Query +
React Hook Form + Zod + Lucide + Leaflet (OpenStreetMap) + Recharts + socket.io-client.

## Run
```bash
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:5000/api/v1
npm run dev            # http://localhost:5173
npm run build          # typecheck + production build
npm run typecheck
```

## Structure
- `src/pages/Public.tsx` — Home, How It Works, About, Contact
- `src/pages/Explore.tsx` — Live Map, Public Reports, Report Details (+ verification)
- `src/pages/RoutesAuth.tsx` — Safe Routes, Login (demo quick-fill), Register
- `src/pages/Dashboard.tsx` — citizen dashboard (overview, my reports, create report + AI, nearby, saved routes, notifications, profile)
- `src/pages/Admin.tsx` — admin operations tabs + field-officer assignments
- `src/components/` — Layout (nav, socket banner, API-offline banner), Leaflet map (divIcon severity pins), shared UI
- `src/services/api.ts` — API client (`{success,data}` envelope, Bearer `rrk_token`), socket origin derivation
- `src/contexts/AuthContext.tsx`, `src/types/`, `src/utils/`

## Honesty rules built in
- No fake submissions/statistics/routes: API failures show clear errors with retry.
- Simulated reports are always labeled **“Simulated demo”**; unverified/outdated (>48h) labeled too.
- Unknown areas are never presented as safe; route risk is explained, never guaranteed.
- AI suggestions are assistive only; contact form is labeled localStorage-only (no backend endpoint).
- Demo login quick-fill: citizen/officer/admin `@rainroute.pk`, password `RainRoute123!` (requires backend seed).
