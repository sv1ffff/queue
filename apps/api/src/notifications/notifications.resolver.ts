import { Args, Int, Mutation, Query, Resolver, Subscription } from '@nestjs/graphql';
import { Inject, UseGuards } from '@nestjs/common';
import { PubSubEngine } from 'graphql-subscriptions';
import { NotificationsService } from './notifications.service';
import { NotificationModel } from '../graphql/models';
import { PUB_SUB } from '../redis/pub-sub.constants';
import { GqlAuthGuard } from '../auth/gql-auth.guard';

@Resolver(() => NotificationModel)
@UseGuards(GqlAuthGuard)
export class NotificationsResolver {
  constructor(
    private readonly notificationsService: NotificationsService,
    @Inject(PUB_SUB) private readonly pubSub: PubSubEngine,
  ) {}

  @Query(() => [NotificationModel])
  notifications(@Args('limit', { type: () => Int, nullable: true }) limit?: number) {
    return this.notificationsService.recent(limit ?? 20);
  }

  @Mutation(() => Int)
  markNotificationsRead() {
    return this.notificationsService.markAllRead();
  }

  @Subscription(() => NotificationModel, { resolve: (payload: any) => payload.notificationCreated })
  notificationCreated() {
    return this.pubSub.asyncIterableIterator('notification.created');
  }
}
