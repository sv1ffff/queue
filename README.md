# Queue

Realtime appointment booking and walk-in queue for clinics and salons.

## Demo

- **Live site:** https://queue.saiff.cyou
- **Front desk (reception dashboard):** https://queue.saiff.cyou/reception/
- **Booking page:** https://queue.saiff.cyou/book/
- **API health:** https://queue-api-santadisx1-6951s-projects.vercel.app/health
- **Demo credentials:** `owner@puresmile.clinic` and `reception@puresmile.clinic`, password `QueueDemo123!` (override with `SEED_PASSWORD`).

A patient books a slot on the public site; the front desk sees it appear instantly on the reception board. Walk-ins get a real position in line and a wait estimate computed from how long visits actually take, not from a fixed guess.

- **Booking site** — Puresmile clinic front end: services, dentists, generated availability, booking flow.
- **Reception board** — today's appointments, the walk-in queue, and live updates over GraphQL subscriptions backed by Redis pub/sub.

## Stack

| Layer | Technology |
| --- | --- |
| API | NestJS 11, GraphQL (Apollo, code-first), Prisma ORM |
| Database | PostgreSQL 16 |
| Cache / locks / events | Redis 7 (distributed lock, pub/sub) |
| Auth | JWT access tokens + rotating refresh tokens, OWNER/STAFF roles |
| Web | Next.js 15 (static export), React 19, TypeScript, Tailwind CSS 4, Apollo Client |
| Infra | Docker Compose, GitHub Actions CI |

## How it works

### Availability is generated, never hardcoded

`AvailabilityService` reads a provider's weekly rules (`AvailabilityRule`), applies per-date exceptions (`AvailabilityException` — a full day off, a blocked hour, or extra hours), then walks each working window in steps of *service duration + buffer*. Every candidate slot that overlaps an existing booking, or that already passed, comes back with `available: false` and a reason. The web client simply renders what the API returns.

### A slot can only be sold once

Three layers, from cheapest to strongest:

1. **Redis lock** — `SET slot:<provider>:<startsAt> <token> NX PX 5000`, released with a Lua compare-and-delete. Concurrent requests for the same slot queue up here instead of hammering Postgres.
2. **Re-check inside the lock** — the second request sees the first booking and returns a conflict.
3. **Partial unique index** — the real guarantee:

```sql
CREATE UNIQUE INDEX "Appointment_active_slot_key"
  ON "Appointment" ("providerId", "startsAt")
  WHERE "status" = 'BOOKED';
```

Cancelled and no-show rows fall out of the index, so the slot frees up again. `SLOT_LOCK_ENABLED=false` disables layer 1, and the test suite proves the database alone still refuses a double booking.

Retries are safe: an appointment may carry an `idempotencyKey` with a unique index, so a repeated request returns the original booking instead of creating a second one.

### The queue estimates with real data

`QueueService.averageServiceMin()` averages completed visits (start → complete) over the last 30 days for that service and falls back to the service duration when there is no history. A walk-in's estimate is the time left for the customer currently in the chair plus one average per person ahead. Positions are re-flowed in a transaction whenever someone finishes.

### Realtime, and the polling fallback

`RedisPubSub` implements the `PubSubEngine` interface on top of Redis `PUBLISH`/`SUBSCRIBE`, so subscriptions work across API instances. Every booking, cancellation and queue change publishes an event; the reception board subscribes over `graphql-ws` and re-renders from the snapshot in the payload.

## Run it

```bash
docker compose up --build
```

- Web: http://localhost:3000
- API: http://localhost:4000/graphql (Apollo playground)
- Health: http://localhost:4000/health

Migrations run automatically when the API container starts. To load demo data (four dentists, five treatments, availability, a couple of bookings and a walk-in):

```bash
docker compose exec api node dist/prisma/seed.js
```

Seeded demo login details are listed in the Demo section above.

### Without Docker

```bash
cd apps/api
npm install
npx prisma migrate deploy
npm run build
npm run start:dev      # or: node dist/src/main.js
```

Set `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` first — see `apps/api/.env.example`.

## Tests

```bash
cd apps/api
npm run build
node --test --test-concurrency=1 dist/test/*.test.js
```

The suite runs against a real PostgreSQL and Redis:

- `booking-concurrency` — twelve simultaneous requests for one slot, exactly one booking, one notification.
- `booking-constraint` — same race with the Redis lock disabled; the unique index still allows one row.
- `idempotency` — repeated and concurrent retries with the same key return one appointment.
- `availability` — weekly rules, a partial time-off, a full day off, and a provider that does not offer the service.
- `queue` — positions, wait estimates, call/start/complete, position reflow, staff-only access.
- `pubsub` — a queue change reaches a separate Redis subscriber, the path the subscriptions use.

CI runs the same suite on every push (`.github/workflows/ci.yml`) with Postgres and Redis service containers.

## API surface

Queries: `services`, `providers`, `availableSlots(providerId, serviceId, date)`, `appointments(date)`, `dayStats(date)`, `queueSnapshot`, `notifications`.

Mutations: `login`, `refreshSession`, `logout`, `bookAppointment`, `cancelAppointment`, `completeAppointment`, `joinQueue`, `callNext`, `startQueueEntry`, `completeQueueEntry`, `markNotificationsRead`.

Subscriptions: `appointmentChanged`, `queueChanged`, `notificationCreated`.

`bookAppointment`, `joinQueue` and the catalogue queries are public; everything else requires a staff token.

## Deploying

Two Vercel projects, one repository:

| Project | Root | What it runs |
| --- | --- | --- |
| `queue-web` | `apps/web` | `next build` static export |
| `queue-api` | `apps/api` | `api/index.ts` — the Nest app behind one serverless function |

Database and cache are hosted: PostgreSQL on Neon, Redis on Upstash. Both have free tiers and neither needs a card.

```bash
# from apps/api
npx prisma migrate deploy   # apply the schema to the hosted database
node dist/prisma/seed.js    # optional demo data
```

Environment for the API project: `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN`, `BUSINESS_TZ`, `ENABLE_SUBSCRIPTIONS=false`.

`ENABLE_SUBSCRIPTIONS=false` is what makes the API serverless-safe: without it the GraphQL module tries to attach a WebSocket server that the platform cannot keep open. With it, the API is plain HTTP and the reception board uses its three-second poll. The WebSocket path is still there for any long-running host.

The web project needs one variable, `NEXT_PUBLIC_API_URL`, pointing at the API's `/graphql` URL. Because the site is a static export, that value is baked in at build time — set it before the first build.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Token signing secrets |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL` | Token lifetimes (default `900s` / `7d`) |
| `BUSINESS_TZ` | Clinic timezone used to build the schedule (default `Africa/Cairo`) |
| `CORS_ORIGIN` | Allowed web origin(s), comma separated |
| `SLOT_LOCK_ENABLED` | Turn the Redis slot lock off (used by one test) |
| `SLOT_LOCK_TTL_MS` | Lock lifetime and acquisition window |

## Repository layout

```
apps/api        NestJS + Prisma + GraphQL API
  prisma/       schema, migrations, seed
  src/          auth, availability, bookings, queue, notifications, redis
  test/         end-to-end suite
apps/web        Next.js clinic site and reception board
docs/           how it works, interview notes
```
