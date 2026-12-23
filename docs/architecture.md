# FleetBooking Architecture

![Architecture diagram](./architecture-diagram.svg)

```
Expo mobile app
    → feature API modules (authApi / ridesApi / adminApi)
    → endpoints.js (Express path catalogue)
    → apiClient.js (JWT + errors)
    → Express REST API
    → services + rideRules.js
    → Mongoose models
    → MongoDB

External: OpenStreetMap tiles (Leaflet WebView) for mock driver GPS
```

## Decisions (short)

1. **JavaScript everywhere on the API path** — easier to walk through in a live demo than TypeScript.
2. **One `endpoints.js` file** — every mobile call maps 1:1 to Express routes listed in the assignment.
3. **JWT + role middleware** — frontend role checks are convenience only; the server enforces CUSTOMER / DRIVER / ADMIN.
4. **Atomic accept** — `findOneAndUpdate({ status: REQUESTED, driverId: null })` prevents two drivers taking the same ride.
5. **Pure `rideRules.js`** — status transitions and fare math have no framework imports; easy to unit-test and explain.
6. **TanStack Query polling** — active ride detail refetches every 5s; WebSockets left as a future improvement.
7. **In-memory Mongo option** — `USE_IN_MEMORY_DB=true` runs a demo without installing MongoDB locally.

## Collections

| Collection | Purpose |
|---|---|
| users | Seeded customer / drivers / admin |
| rides | Bookings + status + fare |
| ridestatushistories | Audit trail of status changes |

## Indexes

- `users.email` unique
- `rides.status + requestedAt` — available ride list
- `rides.customerId + createdAt` — customer history
- `rides.driverId + status` — driver assigned list
- `rides.customerId + idempotencyKey` unique, partial (only when a key is sent) — makes duplicate/retried bookings resolve to one ride

## Duplicate booking control (Scenario 4)

- **UI:** the Request button is disabled while the request is in flight.
- **Idempotency-Key (optional header):** the app sends one key per booking attempt and reuses it on retry. The server returns the existing ride (`200`, `Idempotent-Replay: true`) instead of creating another. Concurrent same-key requests are resolved by a unique partial index; the loser re-reads the winner.
- **Content guard:** an identical pickup/destination/requested-time from the same customer within 10 seconds while still `REQUESTED` returns `409 DUPLICATE_BOOKING`.
