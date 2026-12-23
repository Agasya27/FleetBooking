# FleetBooking API

Base URL: `http://localhost:4000`

**Interactive docs:** open [http://localhost:4000/docs](http://localhost:4000/docs) (Swagger UI).

All successful responses:

```json
{ "success": true, "data": { } }
```

All error responses:

```json
{ "success": false, "error": { "code": "CODE", "message": "..." } }
```

Auth: send `Authorization: Bearer <token>` unless noted.

---

## POST /api/auth/login

**Auth:** none

**Body:**
```json
{ "email": "customer@fleetbook.test", "password": "Password123!" }
```

**Success (200):**
```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": { "id": "...", "name": "...", "email": "...", "role": "CUSTOMER" }
  }
}
```

**Errors:** `UNAUTHORIZED` (401)

---

## POST /api/rides

**Auth:** CUSTOMER

**Body:**
```json
{
  "pickup": "Airport Terminal 1",
  "destination": "Downtown Hotel",
  "requestedAt": "2026-12-23T10:00:00.000Z",
  "distanceKm": 12.5,
  "notes": "Extra luggage"
}
```

**Headers (optional):** `Idempotency-Key: <8-100 chars>` — retrying with the same key returns the original ride (`200`, response header `Idempotent-Replay: true`) rather than creating a duplicate.

**Success (201):** ride object with `status: "REQUESTED"`, `estimatedFare`, ids, timestamps.

**Errors:** `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `DUPLICATE_BOOKING` (409 — identical booking from the same customer within 10s)

---

## GET /api/rides

**Auth:** any logged-in role

| Role | Behaviour |
|------|-----------|
| CUSTOMER | Own rides |
| DRIVER | `?scope=available` → REQUESTED rides; otherwise assigned rides |
| ADMIN | All rides; optional `status`, `customer`, `driver`, `date` (YYYY-MM-DD) |

**Success (200):** `{ "success": true, "data": [ ...rides ] }`

---

## GET /api/rides/:id

**Auth:** logged-in; customers only their own rides

**Success (200):** ride + `history[]`

**Errors:** `NOT_FOUND` (404), `FORBIDDEN` (403)

---

## POST /api/rides/:id/accept

**Auth:** DRIVER

**Body:** none

Atomic accept — only one driver wins.

**Errors:** `RIDE_ALREADY_TAKEN` (409), `NOT_FOUND` (404), `FORBIDDEN` (403)

---

## PATCH /api/rides/:id/status

**Auth:** assigned DRIVER

**Body:**
```json
{ "status": "DRIVER_ARRIVING" }
```

Allowed path: `ACCEPTED → DRIVER_ARRIVING → STARTED → COMPLETED`

**Errors:** `INVALID_TRANSITION` (400), `FORBIDDEN` (403)

---

## POST /api/rides/:id/cancel

**Auth:** CUSTOMER (own ride)

Allowed when status is `REQUESTED`, `ACCEPTED`, or `DRIVER_ARRIVING`.

**Errors:** `INVALID_TRANSITION` (400), `FORBIDDEN` (403)

---

## GET /api/admin/metrics

**Auth:** ADMIN

**Success (200):**
```json
{
  "success": true,
  "data": {
    "totalRides": 10,
    "requestedRides": 2,
    "activeRides": 3,
    "completedRides": 4,
    "cancelledRides": 1,
    "totalCompletedRevenue": 840
  }
}
```
