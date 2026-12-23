import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDb } from './db.js';
import { seedUsers } from './seed.js';

async function start() {
  await connectDb();
  await seedUsers();

  const app = createApp();
  // 0.0.0.0 so phones on the same Wi‑Fi can reach the API (not only localhost)
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`FleetBooking API listening on http://localhost:${env.port}`);
    console.log(`Phone URL example: http://<your-pc-lan-ip>:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
