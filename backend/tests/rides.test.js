import { describe, it, expect } from 'vitest';
import request from 'supertest';
import './setup.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

const app = createApp();

async function login(email) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'Password123!' });
  expect(res.status).toBe(200);
  return res.body.data.token;
}

async function createBooking(token, overrides = {}) {
  return request(app)
    .post('/api/rides')
    .set('Authorization', `Bearer ${token}`)
    .send({
      pickup: 'Airport',
      destination: 'Hotel',
      requestedAt: new Date().toISOString(),
      distanceKm: 10,
      notes: 'Test',
      ...overrides,
    });
}

describe('FleetBooking API', () => {
  it('1. Customer can create a valid booking', async () => {
    const token = await login('customer@fleetbook.test');
    const res = await createBooking(token);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('REQUESTED');
    expect(res.body.data.estimatedFare).toBe(170); // 50 + 10*12
    expect(res.body.data.pickup).toBe('Airport');
  });

  it('2. Booking creation fails when required fields are missing', async () => {
    const token = await login('customer@fleetbook.test');
    const res = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${token}`)
      .send({ pickup: 'Only pickup' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('3. Only a driver can accept a ride', async () => {
    const customerToken = await login('customer@fleetbook.test');
    const created = await createBooking(customerToken);
    const rideId = created.body.data.id;

    const customerAccept = await request(app)
      .post(`/api/rides/${rideId}/accept`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(customerAccept.status).toBe(403);
    expect(customerAccept.body.error.code).toBe('FORBIDDEN');

    const driverToken = await login('driver@fleetbook.test');
    const driverAccept = await request(app)
      .post(`/api/rides/${rideId}/accept`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(driverAccept.status).toBe(200);
    expect(driverAccept.body.data.status).toBe('ACCEPTED');
  });

  it('4. Two drivers cannot accept the same ride', async () => {
    const customerToken = await login('customer@fleetbook.test');
    const created = await createBooking(customerToken);
    const rideId = created.body.data.id;

    const driver1 = await login('driver@fleetbook.test');
    const driver2 = await login('driver2@fleetbook.test');

    const [a, b] = await Promise.all([
      request(app).post(`/api/rides/${rideId}/accept`).set('Authorization', `Bearer ${driver1}`),
      request(app).post(`/api/rides/${rideId}/accept`).set('Authorization', `Bearer ${driver2}`),
    ]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([200, 409]);
    const conflict = a.status === 409 ? a : b;
    expect(conflict.body.error.code).toBe('RIDE_ALREADY_TAKEN');
  });

  it('5. Invalid ride-status transitions are rejected', async () => {
    const customerToken = await login('customer@fleetbook.test');
    const created = await createBooking(customerToken);
    const rideId = created.body.data.id;

    const driverToken = await login('driver@fleetbook.test');
    await request(app)
      .post(`/api/rides/${rideId}/accept`)
      .set('Authorization', `Bearer ${driverToken}`);

    const bad = await request(app)
      .patch(`/api/rides/${rideId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'COMPLETED' });

    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_TRANSITION');

    const still = await request(app)
      .get(`/api/rides/${rideId}`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(still.body.data.status).toBe('ACCEPTED');
  });

  it('6. Customer cannot access another customer ride', async () => {
    const hashUser = await User.create({
      name: 'Other',
      email: 'other@fleetbook.test',
      passwordHash: (await import('bcryptjs')).default.hashSync('Password123!', 10),
      role: 'CUSTOMER',
    });
    void hashUser;

    const token1 = await login('customer@fleetbook.test');
    const created = await createBooking(token1);

    const otherLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'other@fleetbook.test', password: 'Password123!' });
    const token2 = otherLogin.body.data.token;

    const res = await request(app)
      .get(`/api/rides/${created.body.data.id}`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('7. Completed-ride revenue is calculated correctly', async () => {
    const customerToken = await login('customer@fleetbook.test');
    const driverToken = await login('driver@fleetbook.test');
    const adminToken = await login('admin@fleetbook.test');

    const created = await createBooking(customerToken, { distanceKm: 5 });
    const rideId = created.body.data.id;
    // fare = 50 + 5*12 = 110

    await request(app).post(`/api/rides/${rideId}/accept`).set('Authorization', `Bearer ${driverToken}`);
    await request(app).patch(`/api/rides/${rideId}/status`).set('Authorization', `Bearer ${driverToken}`).send({ status: 'DRIVER_ARRIVING' });
    await request(app).patch(`/api/rides/${rideId}/status`).set('Authorization', `Bearer ${driverToken}`).send({ status: 'STARTED' });
    await request(app).patch(`/api/rides/${rideId}/status`).set('Authorization', `Bearer ${driverToken}`).send({ status: 'COMPLETED' });

    const metrics = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(metrics.status).toBe(200);
    expect(metrics.body.data.completedRides).toBe(1);
    expect(metrics.body.data.totalCompletedRevenue).toBe(110);
  });

  it('9. Same Idempotency-Key returns the same ride instead of creating a duplicate', async () => {
    const token = await login('customer@fleetbook.test');
    const send = () =>
      request(app)
        .post('/api/rides')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'test-key-12345678')
        .send({
          pickup: 'Idem A',
          destination: 'Idem B',
          requestedAt: new Date().toISOString(),
          distanceKm: 5,
        });

    const [first, second] = await Promise.all([send(), send()]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
    expect(first.body.data.id).toBe(second.body.data.id);

    const list = await request(app)
      .get('/api/rides?limit=50')
      .set('Authorization', `Bearer ${token}`);
    expect(list.body.data.items.filter((r) => r.pickup === 'Idem A')).toHaveLength(1);
  });

  it('10. Identical booking submitted twice in quick succession is rejected', async () => {
    const token = await login('customer@fleetbook.test');
    const body = {
      pickup: 'Dup A',
      destination: 'Dup B',
      requestedAt: new Date().toISOString(),
      distanceKm: 3,
    };
    const first = await createBooking(token, body);
    const second = await createBooking(token, body);

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('DUPLICATE_BOOKING');
  });
});
