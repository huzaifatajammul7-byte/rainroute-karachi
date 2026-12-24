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
  try {
    await ready;
  } catch (err) {
    // Honest, diagnosable failure instead of a bare FUNCTION_INVOCATION_FAILED.
    // Strip any connection string so credentials can never leak in the message.
    const message = String((err as Error)?.message || err).replace(
      /mongodb(\+srv)?:\/\/[^\s"']+/gi,
      'mongodb://<redacted>',
    );
    console.error('[RainRoute] DB connection failed:', message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        message: 'Database connection failed. Check MONGODB_URI, Atlas Network Access (0.0.0.0/0) and the database user password.',
        error: message.slice(0, 300),
      }),
    );
    return;
  }
  return app(req, res);
}
