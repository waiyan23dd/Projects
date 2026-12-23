# Gate frontend changes and backend API requirements

## Trip breakdown reassignment

The Gate UI calls:

`PUT /api/trips/{tripId}/reassign-after-breakdown`

The Reassign action is shown only when the trip and queue states match:

- `PENDING` trip + `CALLED` queue (breakdown before departure)
- `IN_PROGRESS` trip + `DEPARTED` queue (breakdown during the journey)

The UI refreshes trips, queues, and bookings after a successful reassignment.

**Backend requirement:** The reassignment algorithm lives in the Spring Boot `TripServiceImpl`, not in this Gate frontend. The backend must:

1. Accept broken trips in `PENDING`/`CALLED` and `IN_PROGRESS`/`DEPARTED` states.
2. Consider only subsequent queue numbers on the same queue date and direction.
3. Skip destination trips whose trip/queue/vehicle state makes them unavailable, and skip vehicles without an assigned driver. Do not abort the entire chain merely because one candidate is unavailable.
4. Shift each occupied eligible trip's complete booking group to the next eligible trip; move the broken trip's group to the first eligible trip; stop at the first empty eligible trip.
5. Validate every incoming group's capacity and booking validity before making any changes.
6. Preserve booking/payment statuses, payment records, and fares. Do not split groups or recalculate fares.
7. Set the broken trip to `INTERRUPTED`, the broken vehicle to `MAINTENANCE`, and set the broken queue to `CANCELLED` for a pre-departure breakdown or leave it `DEPARTED` for an in-progress breakdown.

The backend source project was not included in the uploaded ZIP, so no Spring Boot service or repository files have been changed here.

## User Management API

The new Users page:

- Loads all accounts using `GET /api/users`.
- If that endpoint returns HTTP 404/405, it falls back to the existing role endpoints `GET /api/users/role/CUSTOMER`, `/DRIVER`, and `/GATE`.
- Creates an account using `POST /api/users` with `username`, `email`, `password`, `fullName`, `phone`, `address`, `role`, and `status`.

The backend must expose `POST /api/users` for Gate Staff with suitable authorization and password hashing. The frontend does not store or hash passwords itself. If your backend uses a different create-user endpoint or DTO, update the request in `src/pages/Users.jsx` to match it.
