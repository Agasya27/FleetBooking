import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDb } from './db.js';
import { seedUsers } from './seed.js';

async function start() {
  await connectDb();
  await seedUsers();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`FleetBooking API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
