# Eight questions this project invites

**1. "You use a Redis lock and a unique index. Which one actually prevents double booking?"**

The unique index. The lock only serialises concurrent requests so they do not all hit the database at once; it has a TTL, so a slow request could lose it while still writing. The index on `(providerId, startsAt) WHERE status = 'BOOKED'` is what makes a second active booking for the same slot impossible, and the service turns the resulting unique violation into a normal conflict response. There is a test that disables the lock (`SLOT_LOCK_ENABLED=false`) and fires eight simultaneous bookings to show the index alone holds.

**2. "Why a partial index instead of a plain unique constraint?"**

Because a cancelled appointment should free its slot. With a plain unique constraint the cancelled row would keep occupying the slot forever, and the clinic could never re-book it. The partial index only covers `status = 'BOOKED'`, so cancelled and no-show rows drop out of it.

**3. "Walk me through what happens when two people click the same slot at the same millisecond."**

Both requests validate against the generated grid, so both think the slot is free. The first one takes the Redis lock; the second spins for up to the lock TTL waiting for it. The first re-checks, inserts, releases. The second acquires the lock, re-checks, finds the booking, and returns "that time was just taken" without ever reaching the insert. If the lock were unavailable entirely, both would reach the insert and Postgres would reject one of them.

**4. "How are slots generated, and what happens when a dentist takes a day off?"**

Slots come from the provider's weekly rules plus per-date exceptions: the rules give the windows, a time-off exception subtracts a window (or the whole day when it has no minutes), extra-hours exceptions add windows. Then the service steps through each window by duration + buffer and removes anything overlapping an existing booking or already in the past. A day off therefore returns zero slots with no code path of its own.

**5. "Why does the queue estimate use historical data instead of the service duration?"**

Because the advertised duration is aspirational. The estimate averages real `completedAt − startedAt` values from the last 30 days for that service, then adds the time left for whoever is currently in the chair. A clinic that is running long automatically pushes new estimates up; if there is no history it falls back to the service duration.

**6. "What happens to a GraphQL subscription when you run three API instances?"**

Nothing breaks, because the pub/sub engine is Redis, not the process. Every instance subscribes to the same channels; a mutation handled by instance A is published to Redis and delivered to a subscriber connected to instance B. The payload carries the full snapshot, so a client that reconnects does not need a separate query to catch up.

**7. "Is the booking flow idempotent? What if my phone loses signal right after I tap confirm?"**

The client sends an `idempotencyKey` derived from the slot and the customer. It has a unique index, so a retry with the same key returns the appointment that was already created instead of a duplicate or a "slot taken" error. The check happens before the lock, and the unique violation is caught afterwards for the concurrent case.

**8. "Where would this break under real load, and what would you change first?"**

The slot grid is recomputed per request, which is fine for one clinic and would get expensive with hundreds of providers and a wide date range. First fix: cache the generated grid per provider/day in Redis with a short TTL, invalidated on booking and on availability changes. Second: move the queue renumbering to a job when the line gets long, since it currently rewrites every waiting row in a transaction. Third: the notification table grows without bound and would want partitioning or a retention window.
