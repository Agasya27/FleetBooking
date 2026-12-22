/** UI helper — server remains the source of truth. */

export const STATUS_FLOW = [
  'REQUESTED',
  'ACCEPTED',
  'DRIVER_ARRIVING',
  'STARTED',
  'COMPLETED',
];

const NEXT = {
  ACCEPTED: 'DRIVER_ARRIVING',
  DRIVER_ARRIVING: 'STARTED',
  STARTED: 'COMPLETED',
};

export function nextDriverStatus(current) {
  return NEXT[current] || null;
}

export function canCancelStatus(status) {
  return ['REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING'].includes(status);
}

export function statusLabel(status) {
  const labels = {
    REQUESTED: 'Requested',
    ACCEPTED: 'Accepted',
    DRIVER_ARRIVING: 'Driver arriving',
    STARTED: 'In progress',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
  };
  return labels[status] || status;
}
