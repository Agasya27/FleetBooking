/** Pure ride lifecycle + fare helpers — no Express / Mongoose imports. */

export const RIDE_STATUSES = [
  'REQUESTED',
  'ACCEPTED',
  'DRIVER_ARRIVING',
  'STARTED',
  'COMPLETED',
  'CANCELLED',
];

/** Forward transitions only (cancel is handled separately). */
const ALLOWED_TRANSITIONS = {
  REQUESTED: ['ACCEPTED'],
  ACCEPTED: ['DRIVER_ARRIVING'],
  DRIVER_ARRIVING: ['STARTED'],
  STARTED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

const CANCELABLE = new Set(['REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING']);

export function canTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export function canCancel(status) {
  return CANCELABLE.has(status);
}

export function calculateFare(distanceKm, baseFare, perKmRate) {
  const distance = Number(distanceKm);
  if (Number.isNaN(distance) || distance < 0) {
    throw new Error('distanceKm must be a non-negative number');
  }
  return Math.round((baseFare + distance * perKmRate) * 100) / 100;
}

export function nextStatusAfterAccept() {
  return 'ACCEPTED';
}
