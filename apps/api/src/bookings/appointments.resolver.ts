import { Args, ID, Mutation, Query, Resolver, Subscription } from '@nestjs/graphql';
import { Inject, UseGuards } from '@nestjs/common';
import { PubSubEngine } from 'graphql-subscriptions';
import { AppointmentsService } from './appointments.service';
import { AppointmentEvent, AppointmentModel, DayStats } from '../graphql/models';
import { BookAppointmentInput } from '../graphql/inputs';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { PUB_SUB } from '../redis/tokens';

@Resolver(() => AppointmentModel)
export class AppointmentsResolver {
  constructor(
    private readonly appointmentsService: AppointmentsService,
    @Inject(PUB_SUB) private readonly pubSub: PubSubEngine,
  ) {}

  /** Public: the booking flow on the website uses this. */
  @Mutation(() => AppointmentModel)
  bookAppointment(@Args('input') input: BookAppointmentInput) {
    return this.appointmentsService.book(input);
  }

  @Query(() => [AppointmentModel])
  @UseGuards(GqlAuthGuard)
  appointments(@Args('date') date: string) {
    return this.appointmentsService.forDate(date);
  }

  @Query(() => DayStats)
  @UseGuards(GqlAuthGuard)
  dayStats(@Args('date') date: string) {
    return this.appointmentsService.stats(date);
  }

  @Mutation(() => AppointmentModel)
  @UseGuards(GqlAuthGuard)
  cancelAppointment(@Args('id', { type: () => ID }) id: string, @Args('reason', { nullable: true }) reason?: string) {
    return this.appointmentsService.cancel(id, reason);
  }

  @Mutation(() => AppointmentModel)
  @UseGuards(GqlAuthGuard)
  completeAppointment(@Args('id', { type: () => ID }) id: string) {
    return this.appointmentsService.complete(id);
  }

  @Subscription(() => AppointmentEvent, {
    resolve: (payload: any) => payload.appointmentChanged,
  })
  appointmentChanged() {
    return this.pubSub.asyncIterableIterator('appointment.changed');
  }
}
