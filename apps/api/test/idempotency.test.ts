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

test('the same idempotency key returns the same appointment and never books twice', async () => {
  const date = tomorrowISO();
  const providers = await ctx.gql(`{ providers { id services { id } } }`);
  const provider = providers.data.providers[0];
  const serviceId = provider.services[0].id;

  const slots = await ctx.gql(
    `query Slots($providerId: ID!, $serviceId: ID!, $date: String!) {
      availableSlots(providerId: $providerId, serviceId: $serviceId, date: $date) { startsAt available }
    }`,
    { providerId: provider.id, serviceId, date },
  );
  const slot = slots.data.availableSlots.find((s: any) => s.available);

  const input = {
    providerId: provider.id,
    serviceId,
    startsAt: slot.startsAt,
    idempotencyKey: 'retry-key-1',
    customer: { name: 'Retry Customer', phone: '+201000000400' },
  };

  const first = await ctx.gql(BOOK_APPOINTMENT, { input });
  const second = await ctx.gql(BOOK_APPOINTMENT, { input });
  const concurrent = await Promise.all([ctx.gql(BOOK_APPOINTMENT, { input }), ctx.gql(BOOK_APPOINTMENT, { input })]);

  assert.equal(first.data.bookAppointment.id, second.data.bookAppointment.id);
  for (const result of concurrent) {
    assert.equal(result.data.bookAppointment.id, first.data.bookAppointment.id);
  }
  assert.equal(await ctx.prisma.appointment.count(), 1);
});
