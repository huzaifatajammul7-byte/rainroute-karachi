import { createApp } from '../src/app';
import { connectDb } from '../src/config/db';

// Vercel serverless entry: the same Express app, with the DB connection
// established once per warm instance. Socket.IO real-time events require a
// long-lived server (src/index.ts); on serverless the client falls back to
// polling. Set MONGODB_URI (Atlas) for persistent data across instances.
const app = createApp();
let ready: Promise<void> | null = null;

export default async function handler(req: any, res: any) {
  if (!ready) {
    ready = connectDb().catch((err) => {
      ready = null;
      throw err;
    });
  }
  await ready;
  return app(req, res);
}
