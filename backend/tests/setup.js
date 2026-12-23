import { beforeAll, afterAll, beforeEach } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../src/models/User.js';
import { Ride } from '../src/models/Ride.js';
import { RideStatusHistory } from '../src/models/RideStatusHistory.js';

let memoryServer;

export const passwords = {
  customer: 'Password123!',
  driver: 'Password123!',
  driver2: 'Password123!',
  admin: 'Password123!',
};

beforeAll(async () => {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri());
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Ride.deleteMany({}),
    RideStatusHistory.deleteMany({}),
  ]);

  const hash = await bcrypt.hash('Password123!', 10);
  await User.insertMany([
    { name: 'Alice Customer', email: 'customer@fleetbook.test', passwordHash: hash, role: 'CUSTOMER' },
    { name: 'Bob Driver', email: 'driver@fleetbook.test', passwordHash: hash, role: 'DRIVER' },
    { name: 'Dana Driver', email: 'driver2@fleetbook.test', passwordHash: hash, role: 'DRIVER' },
    { name: 'Admin User', email: 'admin@fleetbook.test', passwordHash: hash, role: 'ADMIN' },
  ]);
});
