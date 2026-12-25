import { Args, ID, Mutation, Query, Resolver, Subscription } from '@nestjs/graphql';
import { Inject, UseGuards } from '@nestjs/common';
import { PubSubEngine } from 'graphql-subscriptions';
import { QueueService } from './queue.service';
import { QueueEntryModel, QueueEvent, QueueSnapshot } from '../graphql/models';
import { JoinQueueInput } from '../graphql/inputs';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { PUB_SUB } from '../redis/tokens';

@Resolver(() => QueueEntryModel)
export class QueueResolver {
  constructor(
    private readonly queue: QueueService,
    @Inject(PUB_SUB) private readonly pubSub: PubSubEngine,
  ) {}

  /** Public: the kiosk on the website lets a walk-in join the queue. */
  @Mutation(() => QueueEntryModel)
  joinQueue(@Args('input') input: JoinQueueInput) {
    return this.queue.join(input);
  }

  @Query(() => QueueSnapshot)
  @UseGuards(GqlAuthGuard)
  queueSnapshot() {
    return this.queue.snapshot();
  }

  @Mutation(() => QueueEntryModel)
  @UseGuards(GqlAuthGuard)
  callNext(@Args('providerId', { type: () => ID, nullable: true }) providerId?: string) {
    return this.queue.callNext(providerId);
  }

  @Mutation(() => QueueEntryModel)
  @UseGuards(GqlAuthGuard)
  startQueueEntry(@Args('id', { type: () => ID }) id: string) {
    return this.queue.start(id);
  }

  @Mutation(() => QueueEntryModel)
  @UseGuards(GqlAuthGuard)
  completeQueueEntry(@Args('id', { type: () => ID }) id: string) {
    return this.queue.complete(id);
  }

  @Subscription(() => QueueEvent, { resolve: (payload: any) => payload.queueChanged })
  queueChanged() {
    return this.pubSub.asyncIterableIterator('queue.changed');
  }
}
