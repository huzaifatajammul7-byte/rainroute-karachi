import http from 'http';
import { createApp } from './app';
import { connectDb, disconnectDb } from './config/db';
import { env } from './config/env';
import { initSockets } from './sockets';
import { startOutdatedJob } from './jobs/outdated';

export const startServer = async () => {
  await connectDb();
  const app = createApp();
  const server = http.createServer(app);
  initSockets(server);
  startOutdatedJob();
  await new Promise<void>((resolve) => server.listen(env.port, resolve));
  console.log(`[RainRoute] API listening on http://localhost:${env.port} (health: /api/v1/health)`);
  return server;
};

if (require.main === module) {
  startServer().catch(async (err) => {
    console.error('[RainRoute] Failed to start:', (err as Error).message);
    await disconnectDb().catch(() => undefined);
    process.exit(1);
  });
  const shutdown = async () => {
    await disconnectDb().catch(() => undefined);
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
