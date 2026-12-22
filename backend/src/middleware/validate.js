import { AppError } from './errorHandler.js';

/**
 * Simple body validator.
 * rules: { field: { required?: boolean, type?: 'string'|'number'|'date' } }
 */
export function validateBody(rules) {
  return (req, _res, next) => {
    const errors = [];
    const body = req.body || {};

    for (const [field, rule] of Object.entries(rules)) {
      const value = body[field];
      const missing = value === undefined || value === null || value === '';

      if (rule.required && missing) {
        errors.push(`${field} is required`);
        continue;
      }
      if (missing) continue;

      if (rule.type === 'string' && typeof value !== 'string') {
        errors.push(`${field} must be a string`);
      }
      if (rule.type === 'number') {
        const n = Number(value);
        if (Number.isNaN(n)) errors.push(`${field} must be a number`);
        else if (rule.min !== undefined && n < rule.min) errors.push(`${field} must be >= ${rule.min}`);
        else body[field] = n;
      }
      if (rule.type === 'date') {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) errors.push(`${field} must be a valid date`);
        else body[field] = d;
      }
    }

    if (errors.length) {
      return next(new AppError(400, 'VALIDATION_ERROR', errors.join('; ')));
    }

    req.body = body;
    next();
  };
}
