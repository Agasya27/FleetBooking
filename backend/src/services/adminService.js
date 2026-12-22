import { Ride } from '../models/Ride.js';

export async function getMetrics() {
  const [totalRides, requested, accepted, arriving, started, completed, cancelled] =
    await Promise.all([
      Ride.countDocuments(),
      Ride.countDocuments({ status: 'REQUESTED' }),
      Ride.countDocuments({ status: 'ACCEPTED' }),
      Ride.countDocuments({ status: 'DRIVER_ARRIVING' }),
      Ride.countDocuments({ status: 'STARTED' }),
      Ride.countDocuments({ status: 'COMPLETED' }),
      Ride.countDocuments({ status: 'CANCELLED' }),
    ]);

  const revenueAgg = await Ride.aggregate([
    { $match: { status: 'COMPLETED' } },
    { $group: { _id: null, total: { $sum: '$estimatedFare' } } },
  ]);

  const totalCompletedRevenue = revenueAgg[0]?.total || 0;
  const activeRides = accepted + arriving + started;

  return {
    totalRides,
    requestedRides: requested,
    activeRides,
    completedRides: completed,
    cancelledRides: cancelled,
    totalCompletedRevenue,
  };
}
