import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { AvailabilityService } from './availability.service';
import { SlotModel } from '../graphql/models';

@Resolver()
export class AvailabilityResolver {
  constructor(private readonly availability: AvailabilityService) {}

  @Query(() => [SlotModel])
  availableSlots(
    @Args('providerId', { type: () => ID }) providerId: string,
    @Args('serviceId', { type: () => ID }) serviceId: string,
    @Args('date') date: string,
  ) {
    return this.availability.slots(providerId, serviceId, date);
  }
}
