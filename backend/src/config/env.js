import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fleetbooking',
  jwtSecret: process.env.JWT_SECRET || 'fleetbook-dev-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  baseFare: Number(process.env.BASE_FARE) || 50,
  perKmRate: Number(process.env.PER_KM_RATE) || 12,
};
