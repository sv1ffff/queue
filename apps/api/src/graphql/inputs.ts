import { Field, ID, InputType, Int } from '@nestjs/graphql';

@InputType()
export class CustomerInput {
  @Field() name!: string;
  @Field() phone!: string;
  @Field(() => String, { nullable: true }) email?: string;
  @Field(() => String, { nullable: true }) notes?: string;
}

@InputType()
export class BookAppointmentInput {
  @Field(() => ID) providerId!: string;
  @Field(() => ID) serviceId!: string;
  @Field() startsAt!: string;
  @Field(() => CustomerInput) customer!: CustomerInput;
  @Field(() => String, { nullable: true }) notes?: string;
  @Field(() => String, { nullable: true }) idempotencyKey?: string;
}

@InputType()
export class JoinQueueInput {
  @Field(() => ID) serviceId!: string;
  @Field(() => ID, { nullable: true }) providerId?: string;
  @Field(() => CustomerInput) customer!: CustomerInput;
}
