import { connectDb, disconnectDb, dbMode } from './config/db';
import { seedDemoData, DEMO_PASSWORD } from './services/seed';

/**
 * Standalone seed: `npm run seed`
 * Note: without MONGODB_URI this seeds an ephemeral in-memory DB that
 * disappears when the process exits — the server auto-seeds the same
 * demo data on boot in that mode. With MONGODB_URI it seeds your real DB.
 */
const main = async () => {
  await connectDb();
  const result = await seedDemoData(true);
  console.log(`[RainRoute] Seed complete (${result.reason}). DB mode: ${dbMode}.`);
  if (dbMode === 'local-persistent') {
    console.log('[RainRoute] NOTE: in-memory demo DB — data will not persist after this process exits.');
  }
  console.log(`[RainRoute] Demo accounts (password ${DEMO_PASSWORD}): citizen@, volunteer@, officer@, admin@, super@rainroute.pk`);
  await disconnectDb();
};

main().catch(async (err) => {
  console.error('[RainRoute] Seed failed:', err);
  await disconnectDb().catch(() => undefined);
  process.exit(1);
});
