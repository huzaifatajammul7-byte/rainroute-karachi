# Deployment — RainRoute Karachi

Target: **MongoDB Atlas** (database) + **Render** (backend) + **Vercel** (frontend).

## 1. MongoDB Atlas

1. Create a free cluster at https://www.mongodb.com/atlas
2. Database Access → add a user with read/write on the `rainroute` database.
3. Network Access → allow `0.0.0.0/0` (or Render's egress IPs) for the hackathon demo.
4. Copy the connection string: `mongodb+srv://<user>:<pass>@<cluster>/rainroute?retryWrites=true&w=majority`

## 2. Backend on Render

Option A — Blueprint: push this repo to GitHub, then Render → New → Blueprint → select the repo (`render.yaml` is picked up automatically).

Option B — Manual Web Service:
- Root directory: `server`
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Health check path: `/api/v1/health`

Environment variables:

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `MONGODB_URI` | yes | Atlas string from step 1. Server refuses to boot in production without it. |
| `JWT_SECRET` | yes | Long random string |
| `CLIENT_URL` | yes | Vercel frontend origin (comma-separate multiple) |
| `GEMINI_API_KEY` | no | Enables real Gemini analysis; fallback otherwise |
| `GEMINI_MODEL` | no | Default `gemini-3.5-flash-lite` |
| `CLOUDINARY_*` | no | Cloud image storage. Without it uploads go to local disk, which is **ephemeral on Render** — set Cloudinary for anything real. |
| `SEED_DEMO` | no | `true` seeds labeled simulated data + demo users if DB is empty. Turn back to `false` after first boot. |
| `PUBLIC_BASE_URL` | no | Public backend origin, used for local-upload URLs |

Verify: `https://<your-api>.onrender.com/api/v1/health`

> Note: Render free tier sleeps when idle; first request after sleep takes ~30–60s. Warm it up before a live demo.

## 3. Frontend on Vercel

1. Import the GitHub repo in Vercel.
2. Root directory: `client` · Framework preset: Vite (build `npm run build`, output `dist`). `client/vercel.json` handles SPA rewrites.
3. Environment variable: `VITE_API_URL=https://<your-api>.onrender.com/api/v1`
4. Deploy, then set the backend's `CLIENT_URL` to the Vercel domain and redeploy the backend.

## 4. Post-deploy checklist

- [ ] Health endpoint returns `db: connected`
- [ ] Register a citizen, submit a report with photo + GPS, see it on the map
- [ ] Second account verifies the report; reporter gets a notification
- [ ] Admin verifies + assigns to officer; officer completes; admin resolves
- [ ] Route planner returns OSRM routes with hazard scores
- [ ] Demo accounts removed/passwords changed; simulated data cleared or kept clearly labeled
- [ ] `SEED_DEMO=false`
