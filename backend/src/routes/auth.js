import { Router } from 'express';
import { success } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import * as authService from '../services/authService.js';

const router = Router();

router.post(
  '/login',
  validateBody({
    email: { required: true, type: 'string' },
    password: { required: true, type: 'string' },
  }),
  async (req, res, next) => {
    try {
      const data = await authService.login(req.body.email, req.body.password);
      success(res, data);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
