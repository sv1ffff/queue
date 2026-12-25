import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { PUB_SUB, REDIS_CLIENT } from './tokens';
import { RedisPubSub } from './redis-pubsub';
import { RedisLockService } from './redis-lock.service';
import { RedisLifecycle } from './redis-lifecycle';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('REDIS_URL') ?? 'redis://127.0.0.1:6379';
        return new Redis(url, { maxRetriesPerRequest: null, lazyConnect: false });
      },
    },
    {
      provide: PUB_SUB,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('REDIS_URL') ?? 'redis://127.0.0.1:6379';
        return new RedisPubSub(url);
      },
    },
    RedisLockService,
    RedisLifecycle,
  ],
  exports: [REDIS_CLIENT, PUB_SUB, RedisLockService],
})
export class RedisModule {}
