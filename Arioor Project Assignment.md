## Full-Stack Developer Project Assignment

## Project: Mini Fleet Booking and Tracking Platform

## Objective

Build a small full-stack application through which:

- A customer can create a ride request.

- A driver can view and accept an available ride.

- An administrator can monitor all rides.

- Ride status can move through a defined lifecycle.

- Basic operational metrics can be displayed.

The project does not need to be production-ready. We are primarily evaluating application design, coding fundamentals, problem-solving, API design, data modelling, testing, and the candidate’s ability to explain technical decisions.

## Expected Completion Time

The candidate may spend approximately 8–12 hours on the assignment.

The completed solution should be submitted within 2 days.

We do not expect every optional feature to be completed. A clean, working core application is more important than a large number of incomplete features.

## 1. User Roles

The application should support three user roles.

## Customer

A customer should be able to:

- Log in.

- Create a ride request.

- Enter pickup and destination details.

- View their bookings.

- View the current status of a booking.

- Cancel a booking before the ride starts.


## Driver

A driver should be able to:

- Log in.

- View available ride requests.

- Accept one available ride.

- View assigned rides.

- Update the ride status.

## Administrator

An administrator should be able to:

- View all bookings.

- Filter bookings by status.

- View booking and driver details.

- See basic operational metrics.

## 2. Ride Lifecycle

Each ride should follow this lifecycle:

REQUESTED

↓

ACCEPTED

↓

DRIVER_ARRIVING

↓

STARTED

↓

COMPLETED

A ride may also move to:

CANCELLED

The application should prevent invalid transitions.

## Examples:

- A completed ride cannot be cancelled.

- A ride cannot move directly from REQUESTED to COMPLETED.

- A driver cannot start a ride that has not been accepted.

- Two drivers must not be able to accept the same ride.


## 3. Core Functional Requirements

## 3.1 Authentication

Implement a simple authentication mechanism.

Acceptable options include:

- Email and password authentication

- Firebase Authentication

- JWT-based authentication

- Mock authentication with predefined users

The backend must verify the user’s role before allowing role-specific operations.

Frontend role checks alone are not sufficient.

## 3.2 Customer Booking Form

The customer should be able to enter:

- Pickup location

- Destination

- Requested pickup date and time

- Optional notes

The system should automatically generate:

- Booking ID

- Booking timestamp

- Initial status

- Estimated fare

A simple fare calculation may be used, such as:

Base fare + estimated distance × per-kilometre rate

Actual Google Maps integration is optional. The candidate may use manually entered distance or mock coordinates.

## 3.3 Available Rides

Drivers should be able to view rides with the status REQUESTED.

Each available ride should display:


- Booking ID

- Pickup

- Destination

- Requested time

- Estimated fare

- Customer name

A driver should be able to accept a ride.

The backend must prevent multiple drivers from accepting the same ride.

## 3.4 Ride Status Updates

The assigned driver should be able to update the ride through the supported lifecycle.

Each status change should be recorded in a ride-history collection or table.

A history record should contain:

- Ride ID

- Previous status

- New status

- Changed by

- Timestamp

## 3.5 Customer Ride View

The customer should be able to view:

- Current ride status

- Assigned driver

- Pickup and destination

- Fare

- Ride-status history

The page should update after the driver changes the ride status.

Polling, React Query refetching, WebSockets, GraphQL subscriptions, or another sensible approach may be used.

Real-time technology is optional, but the candidate should explain how real-time updates could be added.


## 3.6 Admin Dashboard

Create an administrator dashboard showing:

- Total rides

- Requested rides

- Active rides

- Completed rides

- Cancelled rides

- Total completed-ride revenue

The administrator should be able to filter rides by:

- Status

- Driver

- Customer

- Date

## 4. Technical Expectations

## Frontend

Preferred technologies:

- React or Next.js

- JavaScript or TypeScript

- Tailwind CSS, CSS modules, or another styling approach

- React Query or an equivalent data-fetching library is optional

The frontend should demonstrate:

- Reusable components

- Form validation

- Loading states

- Error states

- Empty states

- Responsive layout

- Clear separation between API and UI logic

## Backend

Preferred technologies:


- Node.js

- Express, Fastify, NestJS, Next.js API routes, or serverless functions

- REST or GraphQL APIs

The backend should demonstrate:

- Request validation

- Authentication

- Role-based authorization

- Centralized error handling

- Suitable HTTP status codes or GraphQL errors

- Separation of routes, services, and data-access logic

- Prevention of duplicate ride acceptance

Python may be used for a small supporting service, but the primary backend should preferably use Node.js because JavaScript and TypeScript are listed as the candidate’s main languages.

## Database

Acceptable databases include:

- MongoDB

- PostgreSQL

- MySQL

- DynamoDB

- Firebase Firestore

At minimum, the data model should include:

## User

- ID

- Name

- Email

- Password hash or authentication-provider ID

- Role

## Ride

- ID

- Customer ID

- Driver ID

- Pickup

- Destination


- Estimated distance

- Estimated fare

- Status

- Requested time

- Created time

- Updated time

## Ride Status History

- ID

- Ride ID

- Previous status

- New status

- Changed by

- Timestamp

The candidate should explain any indexes used and the queries they are intended to support.

## 5. Required APIs

The exact API design may vary, but the application should support equivalent operations.

```
POST /api/auth/login
POST /api/rides
GET /api/rides
GET /api/rides/:id
POST /api/rides/:id/accept
PATCH /api/rides/:id/status
POST /api/rides/:id/cancel
GET /api/admin/metrics
```

The candidate should document:

- Request body

- Response body

- Authentication requirements

- Possible error responses

Swagger/OpenAPI, Postman, GraphQL Playground, or a Markdown API document may be used.


## 6. Important Application Scenarios

The solution should handle the following scenarios.

## Scenario 1: Duplicate acceptance

Two drivers attempt to accept the same ride at nearly the same time.

Expected outcome:

- Only one driver receives the ride.

- The other driver receives a clear error.

- The database remains consistent.

## Scenario 2: Invalid status update

A driver attempts to change a ride directly from ACCEPTED to COMPLETED.

Expected outcome:

- The backend rejects the update.

- The existing ride status remains unchanged.

## Scenario 3: Unauthorized access

A customer attempts to update the status of a ride.

Expected outcome:

- The backend returns an authorization error.

## Scenario 4: Duplicate submission

A customer clicks the booking button more than once.

Expected outcome:

- The UI prevents unnecessary repeated requests.

- The backend should also consider how duplicate bookings could be detected or controlled.

## Scenario 5: Failed API request

The booking API returns an error or times out. Expected outcome:

- The user sees an understandable error.

- The form does not incorrectly show a successful booking.

- The user can retry safely.


## 7. Optional Features

The candidate may implement one or more of the following.

- Map display using Google Maps or OpenStreetMap

- Mock driver coordinates

- Live location updates

- WebSocket or GraphQL subscription updates

- OTP authentication

- Mock payment processing

- Payment-status webhook

- Promo-code support

- Email or in-app notifications

- Docker configuration

- AWS deployment

- Audit logging

- Unit and integration tests

- CI/CD workflow

- Pagination or infinite scrolling

- Offline handling

- SQS or queue-based notification processing

Optional features should not be implemented at the cost of code quality in the core application.

## 8. Testing Requirements

At least five meaningful tests should be included.

Suggested test cases:

- 1. Customer can create a valid booking.

- 2. Booking creation fails when required fields are missing.

- 3. Only a driver can accept a ride.

- 4. Two drivers cannot accept the same ride.

- 5. Invalid ride-status transitions are rejected.

- 6. A customer cannot access another customer’s ride.

- 7. Completed-ride revenue is calculated correctly.

- 8. An expired or invalid authentication token is rejected.


The candidate may use Jest, Vitest, Supertest, Cypress, Playwright, or another suitable

testing framework.

## 9. Submission Requirements

The candidate should submit:

## Source Code

A GitHub repository containing the complete source code.

## README

The README should include:

- Problem overview

- Technology stack

- Setup instructions

- Environment variables

- Database setup

- How to run the frontend

- How to run the backend

- Test instructions

- API documentation

- Assumptions

- Known limitations

- Features not completed

## Architecture Diagram

A simple diagram showing:

Frontend ↓ API or GraphQL Layer ↓ Business Logic ↓ Database

Any external authentication, map, payment, queue, or notification services should also be shown.


## Demo

One of the following:

- Deployed application

- Recorded video demonstration

- Live demonstration during the interview

## Test Users

Provide credentials or instructions for accessing:

- Customer account

- Driver account

- Administrator account

Do not include actual production credentials or secret keys in the repository.

## 10. Candidate Presentation

The candidate should give a 15–20 minute presentation.

The presentation should cover:

- 1. Application demonstration

- 2. Architecture

- 3. Database design

- 4. API design

- 5. Authentication and authorization

- 6. Prevention of duplicate ride acceptance

- 7. Error handling

- 8. Testing approach

- 9. Deployment approach

- 10. Known limitations

- 11. Improvements for production scale

The candidate should also identify one technical decision they would change after completing the project.
