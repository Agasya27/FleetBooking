import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { success } from '../middleware/errorHandler.js';
import * as adminService from '../services/adminService.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/metrics', async (_req, res, next) => {
  try {
    const metrics = await adminService.getMetrics();
    success(res, metrics);
  } catch (err) {
    next(err);
  }
});

export default router;
