import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DateTime } from 'luxon';
import { PrismaService } from '../prisma/prisma.service';

export interface Window {
  start: number;
  end: number;
}

export interface Slot {
  startsAt: string;
  endsAt: string;
  available: boolean;
  reason: string | null;
}

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  get timezone(): string {
    return this.config.get<string>('BUSINESS_TZ') ?? 'Africa/Cairo';
  }

  /** Business-timezone start/end of the day that contains `dateISO` (YYYY-MM-DD). */
  dayRange(dateISO: string): { start: DateTime; end: DateTime } {
    const day = DateTime.fromISO(dateISO, { zone: this.timezone }).startOf('day');
    if (!day.isValid) throw new BadRequestException('Invalid date, expected YYYY-MM-DD');
    return { start: day, end: day.plus({ days: 1 }) };
  }

  todayISO(): string {
    return DateTime.now().setZone(this.timezone).toISODate()!;
  }

  /**
   * Working windows for one provider on one day, in minutes from local midnight.
   * Weekly rules first, then per-date exceptions: a TIME_OFF entry carves time
   * out (or removes the whole day), an EXTRA_HOURS entry adds a window.
   */
  async windowsFor(providerId: string, day: DateTime): Promise<Window[]> {
    const weekday = day.weekday % 7; // Luxon: 1 = Monday ... 7 = Sunday -> 0 = Sunday
    const dateKey = day.startOf('day').toUTC().toJSDate();

    const [rules, exceptions] = await Promise.all([
      this.prisma.availabilityRule.findMany({ where: { providerId, weekday } }),
      this.prisma.availabilityException.findMany({ where: { providerId, date: dateKey } }),
    ]);

    const timeOff = exceptions.filter((e) => e.kind === 'TIME_OFF');
    const extra = exceptions.filter((e) => e.kind === 'EXTRA_HOURS');
    const fullDayOff = timeOff.some((e) => e.startMin === null || e.endMin === null);

    let windows: Window[] = fullDayOff ? [] : rules.map((r) => ({ start: r.startMin, end: r.endMin }));

    for (const off of timeOff) {
      if (off.startMin === null || off.endMin === null) continue;
      windows = windows.flatMap((w) => this.subtract(w, { start: off.startMin!, end: off.endMin! }));
    }

    for (const add of extra) {
      windows.push({ start: add.startMin ?? 0, end: add.endMin ?? 24 * 60 });
    }

    return windows.filter((w) => w.end > w.start).sort((a, b) => a.start - b.start);
  }

  /**
   * Bookable slots for a provider + service on a date. Slots are generated from
   * the provider's availability rules, never hardcoded: step = service duration
   * + buffer, and any slot that overlaps an existing booking or is already in
   * the past comes back unavailable with the reason.
   */
  async slots(providerId: string, serviceId: string, dateISO: string): Promise<Slot[]> {
    const [provider, service] = await Promise.all([
      this.prisma.provider.findUnique({ where: { id: providerId }, include: { services: true } }),
      this.prisma.service.findUnique({ where: { id: serviceId } }),
    ]);

    if (!provider || !provider.active) throw new NotFoundException('Provider not found');
    if (!service || !service.active) throw new NotFoundException('Service not found');
    if (!provider.services.some((s) => s.serviceId === serviceId)) {
      throw new BadRequestException('This provider does not offer that service');
    }

    const { start, end } = this.dayRange(dateISO);
    const windows = await this.windowsFor(providerId, start);
    const step = service.durationMin + service.bufferMin;

    const booked = await this.prisma.appointment.findMany({
      where: {
        providerId,
        status: 'BOOKED',
        startsAt: { gte: start.toUTC().toJSDate(), lt: end.toUTC().toJSDate() },
      },
      select: { startsAt: true, endsAt: true },
    });

    const now = DateTime.utc();
    const slots: Slot[] = [];

    for (const window of windows) {
      for (let minute = window.start; minute + service.durationMin <= window.end; minute += step) {
        const slotStart = start.plus({ minutes: minute });
        const slotEnd = slotStart.plus({ minutes: service.durationMin });
        const blockedUntil = slotEnd.plus({ minutes: service.bufferMin });

        const overlaps = booked.some((appointment) => {
          const bookedStart = DateTime.fromJSDate(appointment.startsAt, { zone: 'utc' });
          const bookedEnd = DateTime.fromJSDate(appointment.endsAt, { zone: 'utc' }).plus({
            minutes: service!.bufferMin,
          });
          return bookedStart < blockedUntil && bookedEnd > slotStart;
        });

        const isPast = slotStart.toUTC() <= now;
        slots.push({
          startsAt: slotStart.toUTC().toISO()!,
          endsAt: slotEnd.toUTC().toISO()!,
          available: !overlaps && !isPast,
          reason: overlaps ? 'BOOKED' : isPast ? 'PAST' : null,
        });
      }
    }

    return slots;
  }

  private subtract(window: Window, cut: Window): Window[] {
    if (cut.end <= window.start || cut.start >= window.end) return [window];
    const parts: Window[] = [];
    if (cut.start > window.start) parts.push({ start: window.start, end: cut.start });
    if (cut.end < window.end) parts.push({ start: cut.end, end: window.end });
    return parts;
  }
}
