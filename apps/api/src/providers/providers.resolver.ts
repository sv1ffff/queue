import { Args, Query, Resolver } from '@nestjs/graphql';
import { ProvidersService } from './providers.service';
import { ProviderModel } from '../graphql/models';

@Resolver(() => ProviderModel)
export class ProvidersResolver {
  constructor(private readonly providersService: ProvidersService) {}

  @Query(() => [ProviderModel])
  async providers(@Args('serviceId', { nullable: true }) serviceId?: string) {
    const providers = await this.providersService.findAll(serviceId);
    return providers.map((provider) => ({
      ...provider,
      services: provider.services.map((link) => link.service),
    }));
  }
}
