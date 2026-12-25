import { Query, Resolver } from '@nestjs/graphql';
import { ServicesService } from './services.service';
import { ServiceModel } from '../graphql/models';

@Resolver(() => ServiceModel)
export class ServicesResolver {
  constructor(private readonly servicesService: ServicesService) {}

  @Query(() => [ServiceModel])
  services() {
    return this.servicesService.findAll();
  }
}
