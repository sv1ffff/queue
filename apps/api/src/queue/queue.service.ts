import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { PubSubEngine } from 'graphql-subscriptions';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityService } from '../availability/availability.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PUB_SUB } from '../redis/pub-sub.constants';
import { JoinQueueInput } from '../graphql/inputs';

const entryInclude = { customer: true, service: true, provider: true } satisfies Prisma.QueueEntryInclude;
const appointmentInclude = { provider: true, service: true, customer: true } satisfies Prisma.AppointmentInclude;

export interface QueueSnapshot {
  waiting: any[];
  inService: any[];
  upcoming: any[];
  averageServiceMin: number;
}

@Injectable()
export class QueueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availability: AvailabilityService,
    private readonly notifications: NotificationsService,
    @Inject(PUB_SUB) private readonly pubSub: PubSubEngine,
  ) {}

  /**
   * Expected wait for a new walk-in, in minutes.
   *
   * Uses the real average of completed visits for the service over the last
   * 30 days (start -> complete), not the advertised duration, so a busy day
   * pushes the estimate up on its own. Falls back to the service duration
   * while there is no history yet.
   */
  async averageServiceMin(serviceId?: string): Promise<number> {
    const since = DateTime.utc().minus({ days: 30 }).toJSDate();
    const completed = await this.prisma.queueEntry.findMany({
      where: {
        status: 'DONE',
        startedAt: { not: null },
        completedAt: { not: null, gte: since },
        ...(serviceId ? { serviceId } : {}),
      },
      select: { startedAt: true, completedAt: true },
    });

    if (completed.length > 0) {
      const total = completed.reduce(
        (sum, entry) => sum + (entry.completedAt!.getTime() - entry.startedAt!.getTime()) / 60000,
        0,
      );
      return Math.max(1, Math.round(total / completed.length));
    }

    if (serviceId) {
      const service = await this.prisma.service.findUnique({ where: { id: serviceId } });
      return service?.durationMin ?? 30;
    }

    const services = await this.prisma.service.findMany({ where: { active: true }, select: { durationMin: true } });
    if (!services.length) return 30;
    return Math.round(services.reduce((sum, s) => sum + s.durationMin, 0) / services.length);
  }

  /** Minutes left for the visit that is currently in the chair, 0 when idle. */
  private async remainingInService(): Promise<number> {
    const current = await this.prisma.queueEntry.findFirst({
      where: { status: 'IN_SERVICE', startedAt: { not: null } },
      orderBy: { startedAt: 'desc' },
    });
    if (!current?.startedAt) return 0;
    const avg = await this.averageServiceMin(current.serviceId);
    const elapsed = (Date.now() - current.startedAt.getTime()) / 60000;
    return Math.max(0, Math.round(avg - elapsed));
  }

  async join(input: JoinQueueInput) {
    const service = await this.prisma.service.findUnique({ where: { id: input.serviceId } });
    if (!service || !service.active) throw new NotFoundException('Service not found');

    if (input.providerId) {
      const provider = await this.prisma.provider.findUnique({
        where: { id: input.providerId },
        include: { services: true },
      });
      if (!provider) throw new NotFoundException('Provider not found');
      if (!provider.services.some((link) => link.serviceId === input.serviceId)) {
        throw new BadRequestException('This provider does not offer that service');
      }
    }

    const customer = await this.prisma.customer.upsert({
      where: { phone: input.customer.phone.trim() },
      update: { name: input.customer.name.trim() },
      create: {
        name: input.customer.name.trim(),
        phone: input.customer.phone.trim(),
        email: input.customer.email,
        notes: input.customer.notes,
      },
    });

    const duplicate = await this.prisma.queueEntry.findFirst({
      where: { customerId: customer.id, status: { in: ['WAITING', 'CALLED', 'IN_SERVICE'] } },
    });
    if (duplicate) throw new BadRequestException('This customer is already in the queue');

    const position = (await this.prisma.queueEntry.count({ where: { status: 'WAITING' } })) + 1;
    const avg = await this.averageServiceMin(input.serviceId);
    const remaining = await this.remainingInService();
    const estimatedWaitMin = Math.round(remaining + (position - 1) * avg);

    const entry = await this.prisma.queueEntry.create({
      data: {
        customerId: customer.id,
        serviceId: input.serviceId,
        providerId: input.providerId,
        position,
        estimatedWaitMin,
      },
      include: entryInclude,
    });

    await this.notifications.create({
      type: 'QUEUE_JOINED',
      title: 'Walk-in joined the queue',
      body: `${entry.customer.name} is number ${entry.position} for ${entry.service.name}`,
      queueEntryId: entry.id,
    });
    await this.broadcast('QUEUE_JOINED');
    return entry;
  }

  async callNext(providerId?: string) {
    const next = await this.prisma.queueEntry.findFirst({
      where: { status: 'WAITING' },
      orderBy: [{ position: 'asc' }, { joinedAt: 'asc' }],
      include: entryInclude,
    });
    if (!next) throw new BadRequestException('Nobody is waiting');

    const entry = await this.prisma.queueEntry.update({
      where: { id: next.id },
      data: { status: 'CALLED', calledAt: new Date(), providerId: providerId ?? next.providerId },
      include: entryInclude,
    });

    await this.notifications.create({
      type: 'QUEUE_CALLED',
      title: 'Next customer called',
      body: `${entry.customer.name} is up for ${entry.service.name}`,
      queueEntryId: entry.id,
    });
    await this.broadcast('QUEUE_CALLED');
    return entry;
  }

  async start(id: string) {
    const entry = await this.prisma.queueEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException('Queue entry not found');
    if (!['WAITING', 'CALLED'].includes(entry.status)) {
      throw new BadRequestException('This customer is not waiting');
    }

    const updated = await this.prisma.queueEntry.update({
      where: { id },
      data: { status: 'IN_SERVICE', startedAt: new Date(), calledAt: entry.calledAt ?? new Date() },
      include: entryInclude,
    });

    await this.notifications.create({
      type: 'QUEUE_STARTED',
      title: 'Service started',
      body: `${updated.customer.name} started ${updated.service.name}`,
      queueEntryId: updated.id,
    });
    await this.broadcast('QUEUE_STARTED');
    return updated;
  }

  async complete(id: string) {
    const entry = await this.prisma.queueEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException('Queue entry not found');
    if (entry.status !== 'IN_SERVICE') throw new BadRequestException('This customer has not started yet');

    const updated = await this.prisma.queueEntry.update({
      where: { id },
      data: { status: 'DONE', completedAt: new Date() },
      include: entryInclude,
    });

    await this.reflowPositions();

    await this.notifications.create({
      type: 'QUEUE_DONE',
      title: 'Service completed',
      body: `${updated.customer.name} finished ${updated.service.name}`,
      queueEntryId: updated.id,
    });
    await this.broadcast('QUEUE_DONE');
    return updated;
  }

  async snapshot(): Promise<QueueSnapshot> {
    const today = this.availability.dayRange(this.availability.todayISO());
    const [waiting, inService, upcoming, averageServiceMin] = await Promise.all([
      this.prisma.queueEntry.findMany({
        where: { status: 'WAITING' },
        include: entryInclude,
        orderBy: [{ position: 'asc' }, { joinedAt: 'asc' }],
      }),
      this.prisma.queueEntry.findMany({
        where: { status: { in: ['CALLED', 'IN_SERVICE'] } },
        include: entryInclude,
        orderBy: { joinedAt: 'asc' },
      }),
      this.prisma.appointment.findMany({
        where: {
          status: 'BOOKED',
          startsAt: { gte: today.start.toUTC().toJSDate(), lt: today.end.toUTC().toJSDate() },
        },
        include: appointmentInclude,
        orderBy: { startsAt: 'asc' },
      }),
      this.averageServiceMin(),
    ]);

    return { waiting, inService, upcoming, averageServiceMin };
  }

  /** Keep positions dense after someone leaves the queue. */
  private async reflowPositions() {
    const waiting = await this.prisma.queueEntry.findMany({
      where: { status: 'WAITING' },
      orderBy: [{ position: 'asc' }, { joinedAt: 'asc' }],
    });
    const avg = await this.averageServiceMin();
    const remaining = await this.remainingInService();

    await this.prisma.$transaction(
      waiting.map((entry, index) =>
        this.prisma.queueEntry.update({
          where: { id: entry.id },
          data: {
            position: index + 1,
            estimatedWaitMin: Math.round(remaining + index * (entry.serviceId ? avg : avg)),
          },
        }),
      ),
    );
  }

  private async broadcast(type: string) {
    const snapshot = await this.snapshot();
    await this.pubSub.publish('queue.changed', {
      queueChanged: { type, at: new Date().toISOString(), snapshot },
    });
  }
}
