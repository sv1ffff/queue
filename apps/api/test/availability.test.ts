import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import { DateTime } from 'luxon';
import { boot, createClinic, resetDatabase, TZ, TestContext } from './helpers';

let ctx: TestContext;

before(async () => {
  ctx = await boot();
  await resetDatabase(ctx.prisma);
});

after(async () => {
  await ctx.close();
});

const SLOTS = `query Slots($providerId: ID!, $serviceId: ID!, $date: String!) {
  availableSlots(providerId: $providerId, serviceId: $serviceId, date: $date) { startsAt }
}`;

const localTimes = (slots: any[]) =>
  slots.map((slot) => DateTime.fromISO(slot.startsAt, { zone: 'utc' }).setZone(TZ).toFormat('HH:mm'));

test('slots follow the weekly rule and the service duration', async () => {
  const { provider, service } = await createClinic(ctx.prisma, 60, 0);
  await ctx.prisma.availabilityRule.deleteMany({ where: { providerId: provider.id } });
  const target = DateTime.now().setZone(TZ).plus({ days: 2 });
  await ctx.prisma.availabilityRule.create({
    data: { providerId: provider.id, weekday: target.weekday % 7, startMin: 9 * 60, endMin: 12 * 60 },
  });

  const result = await ctx.gql(SLOTS, { providerId: provider.id, serviceId: service.id, date: target.toISODate()! });
  assert.deepEqual(localTimes(result.data.availableSlots), ['09:00', '10:00', '11:00']);
});

test('a TIME_OFF exception removes only the affected window', async () => {
  const { provider, service } = await createClinic(ctx.prisma, 60, 0);
  const target = DateTime.now().setZone(TZ).plus({ days: 3 });
  await ctx.prisma.availabilityException.create({
    data: {
      providerId: provider.id,
      date: target.startOf('day').toUTC().toJSDate(),
      kind: 'TIME_OFF',
      startMin: 10 * 60,
      endMin: 11 * 60,
    },
  });

  const result = await ctx.gql(SLOTS, { providerId: provider.id, serviceId: service.id, date: target.toISODate()! });
  const times = localTimes(result.data.availableSlots);
  assert.ok(!times.includes('10:00'), 'the hour off must not be offered');
  assert.ok(times.includes('09:00') && times.includes('11:00'));
});

test('a full-day TIME_OFF leaves no slots', async () => {
  const { provider, service } = await createClinic(ctx.prisma, 30, 0);
  const target = DateTime.now().setZone(TZ).plus({ days: 4 });
  await ctx.prisma.availabilityException.create({
    data: { providerId: provider.id, date: target.startOf('day').toUTC().toJSDate(), kind: 'TIME_OFF', note: 'Holiday' },
  });

  const result = await ctx.gql(SLOTS, { providerId: provider.id, serviceId: service.id, date: target.toISODate()! });
  assert.equal(result.data.availableSlots.length, 0);
});

test('a provider cannot be booked for a service they do not offer', async () => {
  const { provider } = await createClinic(ctx.prisma, 30, 0);
  const otherService = await ctx.prisma.service.create({
    data: { name: 'Not Offered', durationMin: 30, bufferMin: 0, priceCents: 1000 },
  });

  const result = await ctx.gql(SLOTS, {
    providerId: provider.id,
    serviceId: otherService.id,
    date: DateTime.now().setZone(TZ).plus({ days: 1 }).toISODate()!,
  });
  assert.match(result.errors[0].message, /does not offer/i);
});
