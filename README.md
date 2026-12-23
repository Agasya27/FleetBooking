# FleetBook — Mini Fleet Booking & Tracking

Small full-stack assignment app: customers request rides, drivers accept and advance status, admins monitor metrics.

## Stack

| Layer | Tech |
|---|---|
| Mobile | Expo (React Native) + Expo Router + JavaScript |
| API | Node.js + Express + JavaScript |
| DB | MongoDB (Mongoose) — optional in-memory for local demo |
| Auth | JWT + bcrypt, role checks on the server |
| Data fetching | TanStack Query (polling on active rides) |

## Repository layout

```
backend/     Express API + tests
mobile/      Expo app
docs/        Architecture notes
```

## Features completed

- [x] Login for CUSTOMER / DRIVER / ADMIN
- [x] Customer booking form (pickup, destination, time, distance, notes) + fare estimate
- [x] Customer ride list, detail, status history, cancel before start
- [x] Driver available rides + atomic accept
- [x] Driver status updates along lifecycle
- [x] Admin metrics + filtered ride list
- [x] Invalid transition rejection
- [x] **Duplicate-booking control** — `Idempotency-Key` header (unique index) + 10s identical-booking guard (`409 DUPLICATE_BOOKING`)
- [x] Ride status history records
- [x] Loading / error / empty states
- [x] ≥5 API tests (Vitest + Supertest)
- [x] **Pagination** on ride lists (`page` / `limit`)
- [x] **Mock driver coordinates** on accept/status
- [x] **Map display** (OpenStreetMap embed on ride detail + external link)
- [x] **Docker Compose** for API + MongoDB

## Features not completed (optional)

Live GPS streaming, WebSockets, payments, OTP, AWS deploy, CI/CD, promo codes, email/push, offline mode.

## Quick start

### 1. Backend

```powershell
cd backend
copy .env.example .env
npm install
npm start
```

API: `http://localhost:4000`

`USE_IN_MEMORY_DB=true` in `.env` means you do **not** need a local MongoDB install. Data resets when the process stops.

Seed users are created automatically on startup.

### 2. Mobile

```powershell
cd mobile
copy .env.example .env
npm install
npx expo start
```

- Emulator/simulator: `EXPO_PUBLIC_API_URL=http://localhost:4000` (Android emulator uses `10.0.2.2` automatically).
- Physical device: set `EXPO_PUBLIC_API_URL` to your PC LAN IP, e.g. `http://192.168.1.10:4000`.

### 3. Tests

```powershell
cd backend
npm test
npm run smoke
```

### 4. Docker (optional)

```powershell
docker compose up --build
```

API: `http://localhost:4000` · Mongo: `mongodb://127.0.0.1:27017/fleetbooking`

## Test users

| Role | Email | Password |
|---|---|---|
| Customer | `customer@fleetbook.test` | `Password123!` |
| Driver | `driver@fleetbook.test` | `Password123!` |
| Driver 2 | `driver2@fleetbook.test` | `Password123!` |
| Admin | `admin@fleetbook.test` | `Password123!` |

## API

- **Swagger UI:** [http://localhost:4000/docs](http://localhost:4000/docs) (Authorize with JWT after login)
- **OpenAPI JSON:** [http://localhost:4000/api/openapi.json](http://localhost:4000/api/openapi.json)
- Markdown: [backend/docs/API.md](backend/docs/API.md)

Assignment routes:

- `POST /api/auth/login`
- `POST /api/rides`
- `GET /api/rides`
- `GET /api/rides/:id`
- `POST /api/rides/:id/accept`
- `PATCH /api/rides/:id/status`
- `POST /api/rides/:id/cancel`
- `GET /api/admin/metrics`

Mobile path catalogue: [mobile/src/api/endpoints.js](mobile/src/api/endpoints.js)

## Ride lifecycle

```
REQUESTED → ACCEPTED → DRIVER_ARRIVING → STARTED → COMPLETED
REQUESTED | ACCEPTED | DRIVER_ARRIVING → CANCELLED
```

## Assumptions

- Booking **distance is entered by the customer** (no Google Directions / routing API).
- After accept, the API stores **mock driver coordinates**; the mobile app shows them on an **OpenStreetMap** embed (no Google Maps SDK / API key).
- Fare = `BASE_FARE + distanceKm * PER_KM_RATE` (defaults ₹50 + ₹12/km).
- Near-real-time updates use TanStack Query **polling**; WebSockets would invalidate the same queries later.

## Known limitations

- JWT only (no refresh token).
- In-memory DB (`USE_IN_MEMORY_DB=true`) loses data on restart; use real Mongo for persistence.
- Ride lists support **pagination** (`page` / `limit`); admin filters remain simple text/date query params.
- Map GPS is mocked — not live device location streaming.

## Architecture

![FleetBook architecture](docs/architecture-diagram.svg)

Details: [docs/architecture.md](docs/architecture.md).

## GitHub

Remote intended for submission: `https://github.com/Agasya27/FleetBooking.git`
