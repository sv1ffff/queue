import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './services/services.module';
import { ProvidersModule } from './providers/providers.module';
import { AvailabilityModule } from './availability/availability.module';
import { BookingsModule } from './bookings/bookings.module';
import { QueueModule } from './queue/queue.module';
import { NotificationsModule } from './notifications/notifications.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'] }),
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [ConfigService],
      useFactory: () => {
        const options: ApolloDriverConfig = {
          // In-memory schema: serverless filesystems are read-only, and the file
          // is only a development convenience anyway.
          autoSchemaFile: true,
          sortSchema: true,
          playground: true,
          introspection: true,
          context: ({ req, extra }: any) => ({ req, extra }),
        };
        if (process.env.ENABLE_SUBSCRIPTIONS !== 'false') {
          options.subscriptions = { 'graphql-ws': true };
        }
        return options;
      },
    }),
    PrismaModule,
    RedisModule,
    AuthModule,
    ServicesModule,
    ProvidersModule,
    AvailabilityModule,
    BookingsModule,
    QueueModule,
    NotificationsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
