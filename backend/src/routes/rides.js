import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { success } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import * as rideService from '../services/rideService.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  requireRole('CUSTOMER'),
  validateBody({
    pickup: { required: true, type: 'string' },
    destination: { required: true, type: 'string' },
    requestedAt: { required: true, type: 'date' },
    distanceKm: { required: true, type: 'number', min: 0 },
    notes: { required: false, type: 'string' },
  }),
  async (req, res, next) => {
    try {
      const ride = await rideService.createRide(req.user, req.body);
      success(res, ride, 201);
    } catch (err) {
      next(err);
    }
  }
);

router.get('/', async (req, res, next) => {
  try {
    const rides = await rideService.listRides(req.user, req.query);
    success(res, rides);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const ride = await rideService.getRideById(req.user, req.params.id);
    success(res, ride);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/accept', requireRole('DRIVER'), async (req, res, next) => {
  try {
    const ride = await rideService.acceptRide(req.user, req.params.id);
    success(res, ride);
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id/status',
  requireRole('DRIVER'),
  validateBody({
    status: { required: true, type: 'string' },
  }),
  async (req, res, next) => {
    try {
      const ride = await rideService.updateRideStatus(
        req.user,
        req.params.id,
        req.body.status
      );
      success(res, ride);
    } catch (err) {
      next(err);
    }
  }
);

router.post('/:id/cancel', requireRole('CUSTOMER'), async (req, res, next) => {
  try {
    const ride = await rideService.cancelRide(req.user, req.params.id);
    success(res, ride);
  } catch (err) {
    next(err);
  }
});

export default router;
