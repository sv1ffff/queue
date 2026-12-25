import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { PUB_SUB, REDIS_CLIENT } from './tokens';
import { RedisPubSub } from './redis-pubsub';

/**
 * Closes the Redis connections on shutdown. Without this the sockets keep the
 * event loop alive and a finished process (a test run, a container stop) hangs
 * instead of exiting.
 */
@Injectable()
export class RedisLifecycle implements OnModuleDestroy {
  constructor(
    @Inject(REDIS_CLIENT) private readonly client: Redis,
    @Inject(PUB_SUB) private readonly pubSub: RedisPubSub,
  ) {}

  async onModuleDestroy() {
    await this.pubSub.close().catch(() => undefined);
    await this.client.quit().catch(() => undefined);
  }
}
