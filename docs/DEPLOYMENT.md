# Deployment — RainRoute Karachi

Target: **Vercel** (frontend + backend serverless) + **MongoDB Atlas** (database, recommended).

Live deployment:
- Frontend: https://rainroute-karachi.vercel.app (Vercel project `rainroute-karachi`, root directory `client`)
- Backend: https://rainroute-karachi-api.vercel.app (Vercel project `rainroute-karachi-api`, root directory `server`, serverless entry `server/api/index.ts`)

## Backend on Vercel (serverless)

The Express app runs as a Vercel Function via `server/api/index.ts` + `server/vercel.json` (all routes rewrite to the function, `maxDuration: 60`).

Environment variables (Vercel project `rainroute-karachi-api`):

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `MONGODB_URI` | recommended | Atlas connection string for persistent data. Without it, set the two demo flags below. |
| `ALLOW_LOCAL_DB` + `LOCAL_DB_EPHEMERAL` | demo only | `true`/`true` runs an ephemeral in-memory MongoDB seeded with labeled demo data. Data resets on cold starts and is not shared across instances — demo/hackathon use only. Remove once Atlas is set. |
| `JWT_SECRET` | yes | Long random string |
| `CLIENT_URLS` | yes | Comma-separated frontend origins for CORS/sockets |
| `PUBLIC_BASE_URL` | yes | Backend origin, e.g. `https://rainroute-karachi-api.vercel.app` |
| `GEMINI_API_KEY` | no | Real Gemini analysis; honest fallback otherwise |
| `GEMINI_MODEL` | no | Default `gemini-3.5-flash-lite` |
| `CLOUDINARY_*` | no | Cloud image storage. Without it uploads go to `/tmp`, which is ephemeral on Vercel. |
| `SEED_DEMO` | no | Seeds labeled simulated data if the DB is empty |

Notes:
- Socket.IO real-time events need a long-lived server (`npm start` locally or any Node host). On Vercel serverless the client automatically falls back to 30-second polling.
- First request after idle can be slow (cold start; in demo-DB mode it also downloads a MongoDB binary and seeds). Warm it up before a live demo: open `/api/v1/health`.

## Frontend on Vercel

- Root directory: `client`, framework Vite, `client/vercel.json` handles SPA rewrites.
- Environment variable: `VITE_API_URL=https://rainroute-karachi-api.vercel.app/api/v1` (production + preview). Redeploy after changing it — Vite bakes it in at build time.

## MongoDB Atlas (persistent data)

1. Create a free cluster at https://www.mongodb.com/atlas (no card required).
2. Database Access → add a user with read/write on the `rainroute` database.
3. Network Access → allow `0.0.0.0/0` for the hackathon demo.
4. Set `MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/rainroute?retryWrites=true&w=majority` on the backend project, remove `ALLOW_LOCAL_DB`/`LOCAL_DB_EPHEMERAL`, redeploy.

## Post-deploy checklist

- [ ] `GET /api/v1/health` returns `status: ok`, `aiConfigured: true`
- [ ] Register a citizen, submit a report with photo + GPS, see it on the map
- [ ] Second account verifies the report; reporter gets a notification
- [ ] Admin verifies + assigns to officer; officer completes; admin resolves
- [ ] Route planner returns OSRM routes with hazard scores
- [ ] Demo accounts removed/passwords changed before any public launch; simulated data cleared or kept clearly labeled
