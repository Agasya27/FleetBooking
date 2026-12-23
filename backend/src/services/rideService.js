import mongoose from 'mongoose';
import { env } from '../config/env.js';
import {
  calculateFare,
  canCancel,
  canTransition,
} from '../domain/rideRules.js';
import { AppError } from '../middleware/errorHandler.js';
import { Ride } from '../models/Ride.js';
import { RideStatusHistory } from '../models/RideStatusHistory.js';
import { User } from '../models/User.js';

function serializeRide(ride, history = undefined) {
  const obj = {
    id: ride._id.toString(),
    customerId: ride.customerId?._id
      ? ride.customerId._id.toString()
      : ride.customerId?.toString?.() || ride.customerId,
    driverId: ride.driverId
      ? ride.driverId._id
        ? ride.driverId._id.toString()
        : ride.driverId.toString()
      : null,
    pickup: ride.pickup,
    destination: ride.destination,
    estimatedDistanceKm: ride.estimatedDistanceKm,
    estimatedFare: ride.estimatedFare,
    status: ride.status,
    requestedAt: ride.requestedAt,
    notes: ride.notes || '',
    driverLocation: ride.driverLocation?.lat != null
      ? {
          lat: ride.driverLocation.lat,
          lng: ride.driverLocation.lng,
          updatedAt: ride.driverLocation.updatedAt,
        }
      : null,
    createdAt: ride.createdAt,
    updatedAt: ride.updatedAt,
  };

  if (ride.customerId && ride.customerId.name) {
    obj.customer = {
      id: ride.customerId._id.toString(),
      name: ride.customerId.name,
      email: ride.customerId.email,
    };
  }
  if (ride.driverId && ride.driverId.name) {
    obj.driver = {
      id: ride.driverId._id.toString(),
      name: ride.driverId.name,
      email: ride.driverId.email,
    };
  }
  if (history) {
    obj.history = history.map((h) => ({
      id: h._id.toString(),
      previousStatus: h.previousStatus,
      newStatus: h.newStatus,
      changedBy: h.changedBy?.toString?.() || h.changedBy,
      timestamp: h.timestamp,
    }));
  }
  return obj;
}

async function recordHistory(rideId, previousStatus, newStatus, changedBy) {
  await RideStatusHistory.create({
    rideId,
    previousStatus,
    newStatus,
    changedBy,
    timestamp: new Date(),
  });
}

// An identical booking from the same customer inside this window is treated as a double submit.
const DUPLICATE_WINDOW_MS = 10_000;

/**
 * Creates a ride. Duplicate submissions are controlled in two layers:
 *  1. Idempotency-Key: same key => same ride returned (race-safe via unique index).
 *  2. Content guard: identical pickup/destination/time from the same customer within
 *     DUPLICATE_WINDOW_MS is rejected with 409 DUPLICATE_BOOKING.
 * Returns { ride, replayed }.
 */
export async function createRide(customer, payload, idempotencyKey) {
  if (idempotencyKey) {
    const existing = await Ride.findOne({ customerId: customer._id, idempotencyKey });
    if (existing) return { ride: serializeRide(existing), replayed: true };
  }

  const pickup = payload.pickup.trim();
  const destination = payload.destination.trim();

  const duplicate = await Ride.findOne({
    customerId: customer._id,
    pickup,
    destination,
    requestedAt: payload.requestedAt,
    status: 'REQUESTED',
    createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
  });
  if (duplicate) {
    throw new AppError(
      409,
      'DUPLICATE_BOOKING',
      'An identical booking was just submitted. Check My rides before booking again.'
    );
  }

  const estimatedFare = calculateFare(payload.distanceKm, env.baseFare, env.perKmRate);

  let ride;
  try {
    ride = await Ride.create({
      customerId: customer._id,
      pickup,
      destination,
      estimatedDistanceKm: payload.distanceKm,
      estimatedFare,
      status: 'REQUESTED',
      requestedAt: payload.requestedAt,
      notes: payload.notes ? String(payload.notes).trim() : '',
      idempotencyKey: idempotencyKey || undefined,
    });
  } catch (err) {
    // Two simultaneous requests with the same key: the unique index lets only one through.
    if (err?.code === 11000 && idempotencyKey) {
      const winner = await Ride.findOne({ customerId: customer._id, idempotencyKey });
      if (winner) return { ride: serializeRide(winner), replayed: true };
    }
    throw err;
  }

  await recordHistory(ride._id, null, 'REQUESTED', customer._id);
  return { ride: serializeRide(ride), replayed: false };
}

export async function listRides(user, query) {
  const filter = {};

  if (user.role === 'CUSTOMER') {
    filter.customerId = user._id;
  } else if (user.role === 'DRIVER') {
    if (query.scope === 'available') {
      filter.status = 'REQUESTED';
      filter.driverId = null;
    } else {
      filter.driverId = user._id;
    }
  } else if (user.role === 'ADMIN') {
    if (query.status) filter.status = query.status;
    if (query.customer) {
      const customers = await User.find({
        role: 'CUSTOMER',
        $or: [
          { name: new RegExp(query.customer, 'i') },
          { email: new RegExp(query.customer, 'i') },
        ],
      }).select('_id');
      filter.customerId = { $in: customers.map((c) => c._id) };
    }
    if (query.driver) {
      const drivers = await User.find({
        role: 'DRIVER',
        $or: [
          { name: new RegExp(query.driver, 'i') },
          { email: new RegExp(query.driver, 'i') },
        ],
      }).select('_id');
      filter.driverId = { $in: drivers.map((d) => d._id) };
    }
    if (query.date) {
      const day = new Date(query.date);
      if (!Number.isNaN(day.getTime())) {
        const start = new Date(day);
        start.setHours(0, 0, 0, 0);
        const end = new Date(day);
        end.setHours(23, 59, 59, 999);
        filter.requestedAt = { $gte: start, $lte: end };
      }
    }
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;

  const [total, rides] = await Promise.all([
    Ride.countDocuments(filter),
    Ride.find(filter)
      .populate('customerId', 'name email')
      .populate('driverId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ]);

  return {
    items: rides.map((r) => serializeRide(r)),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/** Simple mock GPS near a city center — nudges slightly on each status update. */
function mockDriverLocation(previous) {
  const baseLat = previous?.lat ?? 12.9716;
  const baseLng = previous?.lng ?? 77.5946;
  const jitter = () => (Math.random() - 0.5) * 0.01;
  return {
    lat: Math.round((baseLat + jitter()) * 1e6) / 1e6,
    lng: Math.round((baseLng + jitter()) * 1e6) / 1e6,
    updatedAt: new Date(),
  };
}

export async function getRideById(user, rideId) {
  if (!mongoose.isValidObjectId(rideId)) {
    throw new AppError(404, 'NOT_FOUND', 'Ride not found');
  }

  const ride = await Ride.findById(rideId)
    .populate('customerId', 'name email')
    .populate('driverId', 'name email');

  if (!ride) {
    throw new AppError(404, 'NOT_FOUND', 'Ride not found');
  }

  if (user.role === 'CUSTOMER' && ride.customerId._id.toString() !== user._id.toString()) {
    throw new AppError(403, 'FORBIDDEN', 'You cannot view this ride');
  }
  if (
    user.role === 'DRIVER' &&
    ride.driverId &&
    ride.driverId._id.toString() !== user._id.toString() &&
    ride.status !== 'REQUESTED'
  ) {
    throw new AppError(403, 'FORBIDDEN', 'You cannot view this ride');
  }

  const history = await RideStatusHistory.find({ rideId: ride._id }).sort({ timestamp: 1 });
  return serializeRide(ride, history);
}

export async function acceptRide(driver, rideId) {
  if (!mongoose.isValidObjectId(rideId)) {
    throw new AppError(404, 'NOT_FOUND', 'Ride not found');
  }

  const location = mockDriverLocation(null);

  const ride = await Ride.findOneAndUpdate(
    { _id: rideId, status: 'REQUESTED', driverId: null },
    {
      $set: {
        status: 'ACCEPTED',
        driverId: driver._id,
        driverLocation: location,
      },
    },
    { new: true }
  )
    .populate('customerId', 'name email')
    .populate('driverId', 'name email');

  if (!ride) {
    const existing = await Ride.findById(rideId);
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Ride not found');
    throw new AppError(409, 'RIDE_ALREADY_TAKEN', 'This ride was already accepted by another driver');
  }

  await recordHistory(ride._id, 'REQUESTED', 'ACCEPTED', driver._id);
  return serializeRide(ride);
}

export async function updateRideStatus(driver, rideId, newStatus) {
  if (!mongoose.isValidObjectId(rideId)) {
    throw new AppError(404, 'NOT_FOUND', 'Ride not found');
  }

  const ride = await Ride.findById(rideId);
  if (!ride) throw new AppError(404, 'NOT_FOUND', 'Ride not found');

  if (!ride.driverId || ride.driverId.toString() !== driver._id.toString()) {
    throw new AppError(403, 'FORBIDDEN', 'Only the assigned driver can update this ride');
  }

  if (!canTransition(ride.status, newStatus)) {
    throw new AppError(
      400,
      'INVALID_TRANSITION',
      `Cannot change status from ${ride.status} to ${newStatus}`
    );
  }

  const previous = ride.status;
  ride.status = newStatus;
  ride.driverLocation = mockDriverLocation(ride.driverLocation);
  await ride.save();
  await recordHistory(ride._id, previous, newStatus, driver._id);

  const populated = await Ride.findById(ride._id)
    .populate('customerId', 'name email')
    .populate('driverId', 'name email');

  return serializeRide(populated);
}

export async function cancelRide(customer, rideId) {
  if (!mongoose.isValidObjectId(rideId)) {
    throw new AppError(404, 'NOT_FOUND', 'Ride not found');
  }

  const ride = await Ride.findById(rideId);
  if (!ride) throw new AppError(404, 'NOT_FOUND', 'Ride not found');

  if (ride.customerId.toString() !== customer._id.toString()) {
    throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own rides');
  }

  if (!canCancel(ride.status)) {
    throw new AppError(
      400,
      'INVALID_TRANSITION',
      `Cannot cancel a ride in status ${ride.status}`
    );
  }

  const previous = ride.status;
  ride.status = 'CANCELLED';
  await ride.save();
  await recordHistory(ride._id, previous, 'CANCELLED', customer._id);

  const populated = await Ride.findById(ride._id)
    .populate('customerId', 'name email')
    .populate('driverId', 'name email');

  return serializeRide(populated);
}
