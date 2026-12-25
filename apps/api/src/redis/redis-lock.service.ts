import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.module';

/** Release only if we still own the lock: compare token, delete atomically. */
const RELEASE_SCRIPT = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Small distributed mutex on top of Redis SET NX PX.
 *
 * The lock keeps concurrent requests for the same slot from all hitting the
 * database at once. It is not the source of truth for correctness - the
 * partial unique index on (providerId, startsAt) is - so a lock that expires
 * early can never produce a double booking.
 */
@Injectable()
export class RedisLockService {
  private readonly logger = new Logger(RedisLockService.name);
  private readonly ttlMs: number;
  private readonly enabled: boolean;

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis, config: ConfigService) {
    this.ttlMs = Number(config.get('SLOT_LOCK_TTL_MS') ?? 5000);
    this.enabled = String(config.get('SLOT_LOCK_ENABLED') ?? 'true') !== 'false';
  }

  async withLock<T>(key: string, fn: () => Promise<T>, waitMs = this.ttlMs): Promise<T> {
    if (!this.enabled) return fn();

    const token = randomUUID();
    const deadline = Date.now() + waitMs;
    let acquired = false;

    while (Date.now() < deadline) {
      const result = await this.redis.set(key, token, 'PX', this.ttlMs, 'NX');
      if (result === 'OK') {
        acquired = true;
        break;
      }
      await sleep(15 + Math.floor(Math.random() * 20));
    }

    if (!acquired) {
      throw new ConflictException('That time is being booked right now, try again in a moment');
    }

    try {
      return await fn();
    } finally {
      try {
        await this.redis.eval(RELEASE_SCRIPT, 1, key, token);
      } catch (error) {
        this.logger.warn(`Failed to release lock ${key}: ${(error as Error).message}`);
      }
    }
  }
}
