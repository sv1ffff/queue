import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { AppointmentStatus, NotificationType, QueueStatus, Role } from '@prisma/client';

registerEnumType(AppointmentStatus, { name: 'AppointmentStatus' });
registerEnumType(QueueStatus, { name: 'QueueStatus' });
registerEnumType(Role, { name: 'Role' });
registerEnumType(NotificationType, { name: 'NotificationType' });

@ObjectType()
export class UserModel {
  @Field(() => ID) id!: string;
  @Field() email!: string;
  @Field() name!: string;
  @Field(() => Role) role!: Role;
}

@ObjectType()
export class AuthPayload {
  @Field() accessToken!: string;
  @Field() refreshToken!: string;
  @Field(() => UserModel) user!: UserModel;
}

@ObjectType()
export class ServiceModel {
  @Field(() => ID) id!: string;
  @Field() name!: string;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => Int) durationMin!: number;
  @Field(() => Int) bufferMin!: number;
  @Field(() => Int) priceCents!: number;
}

@ObjectType()
export class ProviderModel {
  @Field(() => ID) id!: string;
  @Field() name!: string;
  @Field() title!: string;
  @Field(() => String, { nullable: true }) bio?: string | null;
  @Field() color!: string;
  @Field(() => [ServiceModel], { nullable: true }) services?: ServiceModel[];
}

@ObjectType()
export class SlotModel {
  @Field() startsAt!: string;
  @Field() endsAt!: string;
  @Field() available!: boolean;
  @Field(() => String, { nullable: true }) reason?: string | null;
}

@ObjectType()
export class CustomerModel {
  @Field(() => ID) id!: string;
  @Field() name!: string;
  @Field() phone!: string;
  @Field(() => String, { nullable: true }) email?: string | null;
  @Field(() => String, { nullable: true }) notes?: string | null;
}

@ObjectType()
export class AppointmentModel {
  @Field(() => ID) id!: string;
  @Field() startsAt!: Date;
  @Field() endsAt!: Date;
  @Field(() => AppointmentStatus) status!: AppointmentStatus;
  @Field(() => Int) priceCents!: number;
  @Field(() => String, { nullable: true }) notes?: string | null;
  @Field(() => ProviderModel, { nullable: true }) provider?: ProviderModel;
  @Field(() => ServiceModel, { nullable: true }) service?: ServiceModel;
  @Field(() => CustomerModel, { nullable: true }) customer?: CustomerModel;
  @Field() createdAt!: Date;
}

@ObjectType()
export class QueueEntryModel {
  @Field(() => ID) id!: string;
  @Field(() => Int) position!: number;
  @Field(() => QueueStatus) status!: QueueStatus;
  @Field() joinedAt!: Date;
  @Field(() => Date, { nullable: true }) calledAt?: Date | null;
  @Field(() => Date, { nullable: true }) startedAt?: Date | null;
  @Field(() => Date, { nullable: true }) completedAt?: Date | null;
  @Field(() => Int, { nullable: true }) estimatedWaitMin?: number | null;
  @Field(() => CustomerModel, { nullable: true }) customer?: CustomerModel;
  @Field(() => ServiceModel, { nullable: true }) service?: ServiceModel;
  @Field(() => ProviderModel, { nullable: true }) provider?: ProviderModel;
}

@ObjectType()
export class NotificationModel {
  @Field(() => ID) id!: string;
  @Field(() => NotificationType) type!: NotificationType;
  @Field() title!: string;
  @Field() body!: string;
  @Field() createdAt!: Date;
  @Field(() => Date, { nullable: true }) readAt?: Date | null;
}

@ObjectType()
export class QueueSnapshot {
  @Field(() => [QueueEntryModel]) waiting!: QueueEntryModel[];
  @Field(() => [QueueEntryModel]) inService!: QueueEntryModel[];
  @Field(() => [AppointmentModel]) upcoming!: AppointmentModel[];
  @Field(() => Int) averageServiceMin!: number;
}

@ObjectType()
export class AppointmentEvent {
  @Field() type!: string;
  @Field() at!: string;
  @Field(() => AppointmentModel, { nullable: true }) appointment?: AppointmentModel | null;
}

@ObjectType()
export class QueueEvent {
  @Field() type!: string;
  @Field() at!: string;
  @Field(() => QueueSnapshot, { nullable: true }) snapshot?: QueueSnapshot | null;
}

@ObjectType()
export class DayStats {
  @Field(() => Int) booked!: number;
  @Field(() => Int) completed!: number;
  @Field(() => Int) cancelled!: number;
  @Field(() => Int) waitingNow!: number;
  @Field(() => Int) inServiceNow!: number;
}
