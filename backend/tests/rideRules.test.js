import { describe, it, expect } from 'vitest';
import {
  calculateFare,
  canCancel,
  canTransition,
} from '../src/domain/rideRules.js';

describe('rideRules', () => {
  it('allows only forward lifecycle steps', () => {
    expect(canTransition('REQUESTED', 'ACCEPTED')).toBe(true);
    expect(canTransition('ACCEPTED', 'COMPLETED')).toBe(false);
    expect(canTransition('STARTED', 'COMPLETED')).toBe(true);
  });

  it('allows cancel only before STARTED', () => {
    expect(canCancel('REQUESTED')).toBe(true);
    expect(canCancel('STARTED')).toBe(false);
    expect(canCancel('COMPLETED')).toBe(false);
  });

  it('calculates fare from base + per-km', () => {
    expect(calculateFare(10, 50, 12)).toBe(170);
  });
});
