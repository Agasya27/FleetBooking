/**
 * Live smoke test against a running server (localhost:4000).
 * Covers customer / driver / admin happy paths + key error cases.
 */
const BASE = process.env.API_URL || 'http://127.0.0.1:4000';

async function req(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function login(email) {
  const { status, json } = await req('POST', '/api/auth/login', {
    body: { email, password: 'Password123!' },
  });
  assert(status === 200 && json?.data?.token, `Login failed for ${email}: ${status}`);
  return json.data;
}

async function main() {
  const results = [];

  // Health
  {
    const { status, json } = await req('GET', '/api/health');
    assert(status === 200 && json?.data?.status === 'ok', 'Health failed');
    results.push('OK health');
  }

  const customer = await login('customer@fleetbook.test');
  const driver = await login('driver@fleetbook.test');
  const driver2 = await login('driver2@fleetbook.test');
  const admin = await login('admin@fleetbook.test');
  results.push('OK login all roles');

  // Customer creates booking
  const created = await req('POST', '/api/rides', {
    token: customer.token,
    body: {
      pickup: 'Smoke Pickup',
      destination: 'Smoke Dest',
      requestedAt: new Date().toISOString(),
      distanceKm: 10,
      notes: 'e2e',
    },
  });
  assert(created.status === 201, `Create ride ${created.status}`);
  assert(created.json.data.status === 'REQUESTED', 'Initial status');
  assert(created.json.data.estimatedFare === 170, `Fare ${created.json.data.estimatedFare}`);
  const rideId = created.json.data.id;
  results.push('OK customer create booking');

  // Validation fail
  const bad = await req('POST', '/api/rides', {
    token: customer.token,
    body: { pickup: 'only' },
  });
  assert(bad.status === 400 && bad.json.error.code === 'VALIDATION_ERROR', 'Validation');
  results.push('OK validation error');

  // Customer cannot accept
  const custAccept = await req('POST', `/api/rides/${rideId}/accept`, { token: customer.token });
  assert(custAccept.status === 403, 'Customer accept forbidden');
  results.push('OK customer cannot accept');

  // Driver accepts
  const accepted = await req('POST', `/api/rides/${rideId}/accept`, { token: driver.token });
  assert(accepted.status === 200 && accepted.json.data.status === 'ACCEPTED', 'Accept');
  results.push('OK driver accept');

  // Second driver conflict
  const conflict = await req('POST', `/api/rides/${rideId}/accept`, { token: driver2.token });
  assert(conflict.status === 409 && conflict.json.error.code === 'RIDE_ALREADY_TAKEN', 'Conflict');
  results.push('OK duplicate accept rejected');

  // Invalid transition
  const badStatus = await req('PATCH', `/api/rides/${rideId}/status`, {
    token: driver.token,
    body: { status: 'COMPLETED' },
  });
  assert(badStatus.status === 400 && badStatus.json.error.code === 'INVALID_TRANSITION', 'Invalid transition');
  results.push('OK invalid transition rejected');

  // Valid lifecycle
  for (const status of ['DRIVER_ARRIVING', 'STARTED', 'COMPLETED']) {
    const r = await req('PATCH', `/api/rides/${rideId}/status`, {
      token: driver.token,
      body: { status },
    });
    assert(r.status === 200 && r.json.data.status === status, `Status ${status}`);
  }
  results.push('OK full status lifecycle');

  // Detail + history
  const detail = await req('GET', `/api/rides/${rideId}`, { token: customer.token });
  assert(detail.status === 200, 'Get ride');
  assert((detail.json.data.history || []).length >= 4, 'History length');
  results.push('OK ride detail + history');

  // Cancel flow on new ride
  const c2 = await req('POST', '/api/rides', {
    token: customer.token,
    body: {
      pickup: 'Cancel Pickup',
      destination: 'Cancel Dest',
      requestedAt: new Date().toISOString(),
      distanceKm: 5,
    },
  });
  const cancelId = c2.json.data.id;
  const cancelled = await req('POST', `/api/rides/${cancelId}/cancel`, { token: customer.token });
  assert(cancelled.status === 200 && cancelled.json.data.status === 'CANCELLED', 'Cancel');
  results.push('OK customer cancel');

  // Cannot cancel completed
  const cancelDone = await req('POST', `/api/rides/${rideId}/cancel`, { token: customer.token });
  assert(cancelDone.status === 400, 'Cancel completed blocked');
  results.push('OK cancel completed blocked');

  // Lists
  const custList = await req('GET', '/api/rides?page=1&limit=10', { token: customer.token });
  assert(custList.status === 200 && Array.isArray(custList.json.data.items), 'Customer list');
  assert(custList.json.data.page === 1, 'Pagination page');
  const avail = await req('GET', '/api/rides?scope=available', { token: driver.token });
  assert(avail.status === 200 && Array.isArray(avail.json.data.items), 'Available list');
  const mine = await req('GET', '/api/rides?scope=mine', { token: driver.token });
  assert(mine.status === 200, 'Driver mine list');
  results.push('OK list endpoints + pagination');

  // Admin metrics
  const metrics = await req('GET', '/api/admin/metrics', { token: admin.token });
  assert(metrics.status === 200, 'Metrics');
  assert(metrics.json.data.completedRides >= 1, 'Completed count');
  assert(metrics.json.data.totalCompletedRevenue >= 170, 'Revenue');
  const adminForbid = await req('GET', '/api/admin/metrics', { token: customer.token });
  assert(adminForbid.status === 403, 'Admin forbidden for customer');
  results.push('OK admin metrics + authz');

  // Bad token
  const badTok = await req('GET', '/api/rides', { token: 'not-a-jwt' });
  assert(badTok.status === 401, 'Bad token');
  results.push('OK invalid token rejected');

  console.log('\nSmoke E2E passed:\n' + results.map((r) => `  ${r}`).join('\n'));
}

main().catch((err) => {
  console.error('\nSmoke E2E FAILED:', err.message);
  process.exit(1);
});
