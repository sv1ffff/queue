import { Inject, Injectable } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { PubSubEngine } from 'graphql-subscriptions';
import { PrismaService } from '../prisma/prisma.service';
import { PUB_SUB } from '../redis/pub-sub.constants';

interface NotifyInput {
  type: NotificationType;
  title: string;
  body: string;
  appointmentId?: string;
  queueEntryId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService, @Inject(PUB_SUB) private readonly pubSub: PubSubEngine) {}

  async create(input: NotifyInput) {
    const notification = await this.prisma.notification.create({ data: input });
    await this.pubSub.publish('notification.created', { notificationCreated: notification });
    return notification;
  }

  recent(limit = 20) {
    return this.prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: Math.min(limit, 100) });
  }

  async markAllRead() {
    const result = await this.prisma.notification.updateMany({
      where: { readAt: null },
      data: { readAt: new Date() },
    });
    return result.count;
  }
}
