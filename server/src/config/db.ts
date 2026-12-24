import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { env } from './env';
import { seedDemoData } from '../services/seed';

let memoryServer: { stop: (opts?: { doCleanup?: boolean }) => Promise<boolean> } | null = null;
export let dbMode: 'atlas' | 'local-persistent' | 'demo-ephemeral' | 'disconnected' = 'disconnected';

export const connectDb = async (): Promise<void> => {
  mongoose.set('strictQuery', true);
  if (env.mongodbUri) {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 15000 });
    dbMode = 'atlas';
    console.log('[RainRoute] Connected to MongoDB (MONGODB_URI).');
  } else if (env.isProduction && process.env.ALLOW_LOCAL_DB !== 'true') {
    throw new Error(
      'MONGODB_URI is required in production. Set it to your MongoDB Atlas connection string, or set ALLOW_LOCAL_DB=true for an ephemeral demo deployment, and restart.',
    );
  } else {
    // No Atlas URI: run a real local MongoDB whose data files persist on
    // disk (server/data/db), so reports survive restarts without any
    // external account. Set MONGODB_URI to use Atlas instead.
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    if (process.env.LOCAL_DB_EPHEMERAL === 'true') {
      // Ephemeral demo mode for serverless hosts (e.g. Vercel functions): real MongoDB in memory, seeded on boot, data resets on
      // restart/redeploy. Use MONGODB_URI (Atlas) for permanent data.
      const server = await MongoMemoryServer.create({
        instance: { storageEngine: 'ephemeralForTest' },
        ...(process.env.VERCEL
          ? { binary: { downloadDir: '/tmp/mongodb-binaries' } }
          : {}),
      });
      memoryServer = server;
      await mongoose.connect(server.getUri('rainroute-karachi'));
      dbMode = 'demo-ephemeral';
      console.log('[RainRoute] DEMO DB: ephemeral in-memory MongoDB (data resets on restart). Set MONGODB_URI for Atlas persistence.');
    } else {
      const dbPath = process.env.LOCAL_DB_PATH
        ? path.resolve(process.env.LOCAL_DB_PATH)
        : path.resolve(__dirname, '../../data/db');
      fs.mkdirSync(dbPath, { recursive: true });
      const server = await MongoMemoryServer.create({
        instance: { dbPath, storageEngine: 'wiredTiger' },
      });
      memoryServer = server;
      await mongoose.connect(server.getUri('rainroute-karachi'));
      dbMode = 'local-persistent';
      console.log(`[RainRoute] LOCAL DB: no MONGODB_URI set — using persistent local MongoDB at ${dbPath}.`);
      console.log('[RainRoute] Data survives restarts. Set MONGODB_URI to use MongoDB Atlas instead.');
    }
  }

  const result = await seedDemoData(env.seedDemo);
  if (result.seeded) console.log(`[RainRoute] Seed: ${result.reason}. Demo reports are simulated and labeled.`);
};

export const disconnectDb = async () => {
  await mongoose.disconnect().catch(() => undefined);
  if (memoryServer) await memoryServer.stop({ doCleanup: false }).catch(() => undefined);
  dbMode = 'disconnected';
};

export const dbStatus = () =>
  mongoose.connection.readyState === 1 ? `connected (${dbMode})` : 'disconnected';
