import mongoose from 'mongoose';
import { RIDE_STATUSES } from '../domain/rideRules.js';

const rideStatusHistorySchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true, index: true },
    previousStatus: { type: String, enum: [...RIDE_STATUSES, null], default: null },
    newStatus: { type: String, enum: RIDE_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const RideStatusHistory = mongoose.model('RideStatusHistory', rideStatusHistorySchema);
