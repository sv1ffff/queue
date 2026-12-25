# How Queue works

A short walk through the parts that are not obvious from the file names.

## 1. From working hours to bookable slots

Each provider has weekly rules:

```
Dr. Salma  · Monday 10:00–19:00 · Tuesday 10:00–19:00 · …
```

and optional per-date exceptions: a whole day off, a blocked window (surgery, lunch), or extra hours for a special clinic day.

`AvailabilityService.slots(providerId, serviceId, date)` does this:

1. Load the rules for that weekday and the exceptions for that date.
2. Subtract every time-off window from the working windows; a time-off row without minutes removes the whole day.
3. Add extra-hour windows.
4. Walk each window in steps of `service.durationMin + service.bufferMin`.
5. Drop any slot that overlaps a booked appointment (the buffer of the existing booking is included in the overlap test) or that is already in the past.

Slots are returned with `available` and a `reason` (`BOOKED` or `PAST`) instead of being filtered out, so the client can show a greyed-out time rather than a gap. Nothing is cached: the grid always reflects the current rules and bookings.

## 2. Booking a slot without selling it twice

```
client → bookAppointment
           ├── idempotencyKey?  → existing appointment returned, no second row
           ├── validate the slot against the generated grid
           ├── Redis lock  lock:slot:<provider>:<startsAt>   (SET NX PX)
           │     ├── re-check for an existing booking
           │     ├── upsert the customer by phone
           │     └── insert the appointment
           ├── partial unique index on (providerId, startsAt) WHERE status = 'BOOKED'
           └── notification row + pub/sub event
```

The Redis lock is an optimisation and a queue: it stops twelve simultaneous requests from all reaching Postgres. It is deliberately *not* the correctness mechanism, because a lock can expire while its holder is still working. The partial unique index is the correctness mechanism: if two transactions ever reach the insert together, Postgres rejects the second with a unique violation, which the service converts into a normal "that time was just taken" error.

Cancelled and no-show appointments fall out of the index, so the slot becomes bookable again. That is why the index is partial instead of a plain unique constraint.

`idempotencyKey` covers the retry case: a client that times out and retries with the same key gets the original appointment back instead of a duplicate or an error.

## 3. Walk-in queue and wait estimates

A walk-in is a `QueueEntry` with a position and an estimate. The estimate is not `position × 30 minutes`; it is built from what actually happens in the clinic:

- `averageServiceMin()` averages `completedAt − startedAt` over completed visits in the last 30 days for that service (falling back to the service's advertised duration while there is no history).
- `remainingInService()` subtracts the elapsed time of the visit currently in the chair from that average.
- The estimate for a new walk-in is `remaining + (position − 1) × average`.

When someone finishes, positions are renumbered inside a transaction so the line never shows gaps, and every waiting estimate is recalculated with the fresh average.

## 4. Realtime, and why Redis is in the middle

The API is stateless; more than one instance can serve traffic. An in-process event emitter would only reach subscribers connected to the same instance, so `RedisPubSub` implements the `PubSubEngine` interface over Redis:

- `publish(trigger, payload)` → `PUBLISH trigger <json>`
- `subscribe(trigger, cb)` → one Redis subscription per trigger, fanned out to the GraphQL iterators
- `unsubscribe(id)` → removes the handler, and drops the Redis subscription when the last handler for that trigger goes away

Every mutation publishes `appointment.changed` and/or `queue.changed` with a full snapshot. The reception board subscribes over `graphql-ws`, and because the payload already contains the snapshot it can re-render without a follow-up query. That also makes the board resilient: if the socket drops and reconnects, the next event brings it fully up to date.

## 5. Auth and roles

- `login` returns a short-lived access token (15 min by default) and a refresh token (7 days).
- Refresh tokens are stored as a SHA-256 hash on the user row and rotated on every refresh, so a stolen refresh token stops working as soon as the real client refreshes.
- `GqlAuthGuard` reads the bearer token from the HTTP header, or from `connectionParams` for WebSocket subscriptions, and enforces `@Roles(...)` when a resolver declares it.
- Public surface: the catalogue queries, `availableSlots`, `bookAppointment` and `joinQueue`. Everything that reads the day's book or moves the queue needs a staff token.
