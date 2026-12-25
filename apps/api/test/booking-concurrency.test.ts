import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import { BOOK_APPOINTMENT, boot, createClinic, createStaffUser, resetDatabase, TestContext, tomorrowISO } from './helpers';

let ctx: TestContext;

before(async () => {
  ctx = await boot();
  await resetDatabase(ctx.prisma);
  await createStaffUser(ctx.prisma);
  await createClinic(ctx.prisma, 45, 15);
});

after(async () => {
  await ctx.close();
});

const SLOTS = `query Slots($providerId: ID!, $serviceId: ID!, $date: String!) {
  availableSlots(providerId: $providerId, serviceId: $serviceId, date: $date) { startsAt available }
}`;

test('twelve simultaneous requests for one slot produce exactly one booking', async () => {
  const date = tomorrowISO();
  const providers = await ctx.gql(`{ providers { id name services { id } } }`);
  const provider = providers.data.providers[0];
  const serviceId = provider.services[0].id;

  const slots = await ctx.gql(SLOTS, { providerId: provider.id, serviceId, date });
  const slot = slots.data.availableSlots.find((s: any) => s.available);
  assert.ok(slot, 'expected at least one open slot');

  const results = await Promise.all(
    Array.from({ length: 12 }, (_, index) =>
      ctx.gql(BOOK_APPOINTMENT, {
        input: {
          providerId: provider.id,
          serviceId,
          startsAt: slot.startsAt,
          customer: { name: `Racer ${index}`, phone: `+2010000001${String(index).padStart(2, '0')}` },
        },
      }),
    ),
  );

  const succeeded = results.filter((r) => r.data?.bookAppointment?.id);
  const failed = results.filter((r) => r.errors?.length);

  assert.equal(succeeded.length, 1, `expected exactly one booking, got ${succeeded.length}`);
  assert.equal(failed.length, 11, `expected eleven conflicts, got ${failed.length}`);
  assert.equal(await ctx.prisma.appointment.count({ where: { startsAt: new Date(slot.startsAt) } }), 1);
  assert.equal(await ctx.prisma.notification.count({ where: { type: 'APPOINTMENT_CREATED' } }), 1);

  const after = await ctx.gql(SLOTS, { providerId: provider.id, serviceId, date });
  const nowUnavailable = after.data.availableSlots.find((s: any) => s.startsAt === slot.startsAt);
  assert.equal(nowUnavailable.available, false, 'slot must be unavailable after the booking');
});

test('booking the same slot twice in a row is refused', async () => {
  const date = tomorrowISO();
  const providers = await ctx.gql(`{ providers { id services { id } } }`);
  const provider = providers.data.providers[0];
  const serviceId = provider.services[0].id;
  const slots = await ctx.gql(SLOTS, { providerId: provider.id, serviceId, date });
  const slot = slots.data.availableSlots.find((s: any) => s.available);

  const first = await ctx.gql(BOOK_APPOINTMENT, {
    input: { providerId: provider.id, serviceId, startsAt: slot.startsAt, customer: { name: 'First', phone: '+201000000200' } },
  });
  assert.ok(first.data.bookAppointment.id);

  const second = await ctx.gql(BOOK_APPOINTMENT, {
    input: { providerId: provider.id, serviceId, startsAt: slot.startsAt, customer: { name: 'Second', phone: '+201000000201' } },
  });
  assert.ok(second.errors?.length, 'second booking must fail');
});
