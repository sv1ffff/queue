# Changelog

## 1.0.0 — 2026-12-30

First release. Running at https://queue.saiff.cyou with a demo clinic behind it.

### What is here

- **Booking site.** Services, providers and availability that is generated rather than stored: weekly rules, per-date exceptions for a day off or a blocked hour, then every window walked in steps of service duration plus buffer. Slots that overlap a booking or have already passed come back marked unavailable with the reason.
- **Reception board.** Today's appointments and the walk-in queue, updating live over GraphQL subscriptions backed by Redis pub/sub, with a polling fallback when websockets are blocked.
- **One slot, one booking.** A Redis lock per slot, a re-check inside the lock, and a partial unique index on `(providerId, startsAt)` where the appointment is still booked. Cancelled and no-show rows fall out of the index, so the slot frees up again. `SLOT_LOCK_ENABLED=false` turns the lock off and the database alone still refuses a double booking.
- **Safe retries.** An appointment may carry an idempotency key with a unique index, so a repeated request returns the original booking instead of creating a second one.
- **Wait estimates from real data.** The average completed visit over the last thirty days for that service, falling back to the service duration when there is no history.
- **Auth.** JWT access tokens with rotating refresh tokens, OWNER and STAFF roles.
- **Running it.** Docker Compose for the API, Postgres, Redis and the web client, migrations applied when the API starts, and seed data with four dentists, five treatments, a few bookings and a walk-in.

### Tests and CI

- e2e tests for availability, concurrent booking for the same slot, the database constraint on its own, idempotency, the walk-in queue and pub/sub.
- CI runs typecheck, build and the e2e suite against a real Postgres 16 and Redis 7.
