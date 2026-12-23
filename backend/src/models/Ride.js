import mongoose from 'mongoose';
import { RIDE_STATUSES } from '../domain/rideRules.js';

const rideSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    pickup: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    estimatedDistanceKm: { type: Number, required: true, min: 0 },
    estimatedFare: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: RIDE_STATUSES,
      default: 'REQUESTED',
      index: true,
    },
    requestedAt: { type: Date, required: true },
    notes: { type: String, default: '', trim: true },
    // Client-supplied key so a retried / double-submitted booking maps to one ride.
    idempotencyKey: { type: String, default: undefined },
    // Optional: mock driver GPS for demo (no real Maps SDK required)
    driverLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

rideSchema.index({ status: 1, requestedAt: -1 });
rideSchema.index({ customerId: 1, createdAt: -1 });
rideSchema.index({ driverId: 1, status: 1 });
// One ride per (customer, idempotency key). Partial so rides without a key are unaffected.
rideSchema.index(
  { customerId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

export const Ride = mongoose.model('Ride', rideSchema);
