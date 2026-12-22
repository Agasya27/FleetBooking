import bcrypt from 'bcryptjs';
import { connectDb, disconnectDb } from './db.js';
import { User } from './models/User.js';

const SEED_USERS = [
  {
    name: 'Alice Customer',
    email: 'customer@fleetbook.test',
    password: 'Password123!',
    role: 'CUSTOMER',
  },
  {
    name: 'Bob Driver',
    email: 'driver@fleetbook.test',
    password: 'Password123!',
    role: 'DRIVER',
  },
  {
    name: 'Dana Driver',
    email: 'driver2@fleetbook.test',
    password: 'Password123!',
    role: 'DRIVER',
  },
  {
    name: 'Admin User',
    email: 'admin@fleetbook.test',
    password: 'Password123!',
    role: 'ADMIN',
  },
];

export async function seedUsers() {
  for (const u of SEED_USERS) {
    const existing = await User.findOne({ email: u.email });
    if (existing) continue;
    const passwordHash = await bcrypt.hash(u.password, 10);
    await User.create({
      name: u.name,
      email: u.email,
      passwordHash,
      role: u.role,
    });
  }
}

async function main() {
  await connectDb();
  await seedUsers();
  console.log('Seed complete. Test users:');
  for (const u of SEED_USERS) {
    console.log(`  ${u.role.padEnd(10)} ${u.email} / ${u.password}`);
  }
  await disconnectDb();
}

const isDirectRun = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/seed.js');
if (isDirectRun) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
