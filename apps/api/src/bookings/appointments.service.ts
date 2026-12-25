import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { DateTime } from 'luxon';
import { PubSubEngine } from 'graphql-subscriptions';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityService } from '../availability/availability.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RedisLockService } from '../redis/redis-lock.service';
import { PUB_SUB } from '../redis/pub-sub.constants';
import { BookAppointmentInput, CustomerInput } from '../graphql/inputs';

const appointmentInclude = {
  provider: true,
  service: true,
  customer: true,
} satisfies Prisma.AppointmentInclude;

export type AppointmentWithRelations = Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>;

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availability: AvailabilityService,
    private readonly locks: RedisLockService,
    private readonly notifications: NotificationsService,
    @Inject(PUB_SUB) private readonly pubSub: PubSubEngine,
  ) {}

  /**
   * Book a slot.
   *
   * Three layers keep a slot from being sold twice:
   *  1. Redis lock on the slot, so concurrent requests are serialised.
   *  2. Re-check inside the lock, so the second request sees the first booking.
   *  3. A partial unique index on (providerId, startsAt) in Postgres, which is
   *     the real guarantee - it holds even if the lock expires or is disabled.
   */
  async book(input: BookAppointmentInput): Promise<AppointmentWithRelations> {
    const startsAt = DateTime.fromISO(input.startsAt, { setZone: true });
    if (!startsAt.isValid) throw new BadRequestException('Invalid start time');

    if (input.idempotencyKey) {
      const existing = await this.prisma.appointment.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: appointmentInclude,
      });
      if (existing) return existing;
    }

    const dateISO = startsAt.setZone(this.availability.timezone).toISODate()!;
    const slot = await this.findSlot(input.providerId, input.serviceId, startsAt.toUTC().toISO()!, dateISO);
    if (!slot.available) {
      throw new ConflictException(
        slot.reason === 'PAST' ? 'That time has already passed' : 'That time was just taken',
      );
    }

    const lockKey = `lock:slot:${input.providerId}:${slot.startsAt}`;

    return this.locks.withLock(lockKey, async () => {
      const clash = await this.prisma.appointment.findFirst({
        where: { providerId: input.providerId, startsAt: new Date(slot.startsAt), status: 'BOOKED' },
        select: { id: true },
      });
      if (clash) throw new ConflictException('That time was just taken');

      const customer = await this.upsertCustomer(input.customer);

      let appointment: AppointmentWithRelations;
      try {
        appointment = await this.prisma.appointment.create({
          data: {
            providerId: input.providerId,
            serviceId: input.serviceId,
            customerId: customer.id,
            startsAt: new Date(slot.startsAt),
            endsAt: new Date(slot.endsAt),
            priceCents: (await this.prisma.service.findUniqueOrThrow({ where: { id: input.serviceId } })).priceCents,
            notes: input.notes,
            idempotencyKey: input.idempotencyKey,
          },
          include: appointmentInclude,
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const raced = await this.prisma.appointment.findUnique({
            where: { idempotencyKey: input.idempotencyKey ?? '__none__' },
            include: appointmentInclude,
          });
          if (raced) return raced;
          throw new ConflictException('That time was just taken');
        }
        throw error;
      }

      await this.notifications.create({
        type: 'APPOINTMENT_CREATED',
        title: 'New booking',
        body: `${appointment.customer.name} booked ${appointment.service.name} with ${appointment.provider.name}`,
        appointmentId: appointment.id,
      });
      await this.publishAppointment('CREATED', appointment);
      await this.pubSub.publish('queue.changed', { queueChanged: { type: 'APPOINTMENT', at: new Date().toISOString(), snapshot: null } });

      return appointment;
    });
  }

  async cancel(id: string, reason?: string) {
    const appointment = await this.prisma.appointment.findUnique({ where: { id }, include: appointmentInclude });
    if (!appointment) throw new NotFoundException('Appointment not found');
    if (appointment.status !== 'BOOKED') throw new BadRequestException('Only a booked appointment can be cancelled');

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: { status: 'CANCELLED', notes: reason ?? appointment.notes },
      include: appointmentInclude,
    });

    await this.notifications.create({
      type: 'APPOINTMENT_CANCELLED',
      title: 'Booking cancelled',
      body: `${updated.customer.name} cancelled ${updated.service.name}`,
      appointmentId: updated.id,
    });
    await this.publishAppointment('CANCELLED', updated);
    await this.pubSub.publish('queue.changed', { queueChanged: { type: 'APPOINTMENT', at: new Date().toISOString(), snapshot: null } });
    return updated;
  }

  async complete(id: string) {
    const appointment = await this.prisma.appointment.findUnique({ where: { id }, include: appointmentInclude });
    if (!appointment) throw new NotFoundException('Appointment not found');
    if (appointment.status !== 'BOOKED') throw new BadRequestException('Only a booked appointment can be completed');

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: { status: 'COMPLETED', completedAt: new Date() },
      include: appointmentInclude,
    });

    await this.notifications.create({
      type: 'APPOINTMENT_COMPLETED',
      title: 'Visit completed',
      body: `${updated.customer.name} finished ${updated.service.name}`,
      appointmentId: updated.id,
    });
    await this.publishAppointment('COMPLETED', updated);
    await this.pubSub.publish('queue.changed', { queueChanged: { type: 'APPOINTMENT', at: new Date().toISOString(), snapshot: null } });
    return updated;
  }

  async forDate(dateISO: string) {
    const { start, end } = this.availability.dayRange(dateISO);
    return this.prisma.appointment.findMany({
      where: { startsAt: { gte: start.toUTC().toJSDate(), lt: end.toUTC().toJSDate() } },
      include: appointmentInclude,
      orderBy: { startsAt: 'asc' },
    });
  }

  async stats(dateISO: string) {
    const day = await this.forDate(dateISO);
    const count = (status: AppointmentStatus) => day.filter((a) => a.status === status).length;
    const [waitingNow, inServiceNow] = await Promise.all([
      this.prisma.queueEntry.count({ where: { status: 'WAITING' } }),
      this.prisma.queueEntry.count({ where: { status: { in: ['CALLED', 'IN_SERVICE'] } } }),
    ]);
    return {
      booked: count('BOOKED'),
      completed: count('COMPLETED'),
      cancelled: count('CANCELLED'),
      waitingNow,
      inServiceNow,
    };
  }

  private async findSlot(providerId: string, serviceId: string, isoStart: string, dateISO: string) {
    const slots = await this.availability.slots(providerId, serviceId, dateISO);
    const match = slots.find((slot) => slot.startsAt === isoStart);
    if (!match) throw new BadRequestException('That time is not part of the schedule');
    return match;
  }

  private async upsertCustomer(input: CustomerInput) {
    const phone = input.phone.trim();
    return this.prisma.customer.upsert({
      where: { phone },
      update: { name: input.name.trim(), email: input.email ?? undefined, notes: input.notes ?? undefined },
      create: { name: input.name.trim(), phone, email: input.email, notes: input.notes },
    });
  }

  private async publishAppointment(type: string, appointment: AppointmentWithRelations) {
    await this.pubSub.publish('appointment.changed', {
      appointmentChanged: { type, at: new Date().toISOString(), appointment },
    });
  }
}
