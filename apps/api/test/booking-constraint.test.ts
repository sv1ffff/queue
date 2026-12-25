import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';

process.env.SLOT_LOCK_ENABLED = 'false';

import { BOOK_APPOINTMENT, boot, createClinic, createStaffUser, resetDatabase, TestContext, tomorrowISO } from './helpers';

let ctx: TestContext;

before(async () => {
  ctx = await boot();
  await resetDatabase(ctx.prisma);
  await createStaffUser(ctx.prisma);
  await createClinic(ctx.prisma, 30, 0);
});

after(async () => {
  await ctx.close();
});

test('the database constraint alone stops a double booking when the redis lock is off', async () => {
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

  const results = await Promise.all(
    Array.from({ length: 8 }, (_, index) =>
      ctx.gql(BOOK_APPOINTMENT, {
        input: {
          providerId: provider.id,
          serviceId,
          startsAt: slot.startsAt,
          customer: { name: `Race ${index}`, phone: `+2010000003${String(index).padStart(2, '0')}` },
        },
      }),
    ),
  );

  const succeeded = results.filter((r) => r.data?.bookAppointment?.id);
  assert.equal(succeeded.length, 1, 'unique index must allow exactly one booking');
  assert.equal(await ctx.prisma.appointment.count(), 1);
});
