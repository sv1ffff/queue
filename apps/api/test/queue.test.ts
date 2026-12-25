import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import { boot, createClinic, createStaffUser, resetDatabase, TestContext } from './helpers';

let ctx: TestContext;
let token: string;
let serviceId: string;

before(async () => {
  ctx = await boot();
  await resetDatabase(ctx.prisma);
  await createStaffUser(ctx.prisma, 'reception@test.local', 'STAFF');
  const { service } = await createClinic(ctx.prisma, 20, 0);
  serviceId = service.id;
  token = await ctx.login('reception@test.local', 'TestPass123!');
});

after(async () => {
  await ctx.close();
});

const JOIN = `mutation Join($input: JoinQueueInput!) {
  joinQueue(input: $input) { id position status estimatedWaitMin customer { name } }
}`;

test('walk-ins get real positions and an estimated wait', async () => {
  const names = ['Walk One', 'Walk Two', 'Walk Three'];
  const entries: any[] = [];
  for (const [index, name] of names.entries()) {
    const result = await ctx.gql(JOIN, {
      input: { serviceId, customer: { name, phone: `+2010000005${String(index).padStart(2, '0')}` } },
    });
    assert.ok(result.data?.joinQueue, JSON.stringify(result.errors));
    entries.push(result.data.joinQueue);
  }

  assert.deepEqual(entries.map((entry) => entry.position), [1, 2, 3]);
  assert.ok(entries[2].estimatedWaitMin >= 40, 'third in line waits for two services');
});

test('the reception can call, start and complete a walk-in, and positions reflow', async () => {
  const next = await ctx.gql(`mutation { callNext { id status position customer { name } } }`, {}, token);
  assert.equal(next.data.callNext.status, 'CALLED');

  const started = await ctx.gql(
    `mutation Start($id: ID!) { startQueueEntry(id: $id) { id status } }`,
    { id: next.data.callNext.id },
    token,
  );
  assert.equal(started.data.startQueueEntry.status, 'IN_SERVICE');

  const busy = await ctx.gql(`{ queueSnapshot { inService { id } waiting { position } averageServiceMin } }`, {}, token);
  assert.equal(busy.data.queueSnapshot.inService.length, 1);

  const done = await ctx.gql(
    `mutation Done($id: ID!) { completeQueueEntry(id: $id) { id status } }`,
    { id: next.data.callNext.id },
    token,
  );
  assert.equal(done.data.completeQueueEntry.status, 'DONE');

  const snapshot = await ctx.gql(`{ queueSnapshot { waiting { position } } }`, {}, token);
  assert.deepEqual(
    snapshot.data.queueSnapshot.waiting.map((entry: any) => entry.position),
    [1, 2],
    'positions must stay dense after someone leaves',
  );
});

test('staff-only queries reject anonymous callers', async () => {
  const result = await ctx.gql(`{ queueSnapshot { waiting { id } } }`);
  assert.match(result.errors[0].message, /sign in/i);
});

test('the same phone cannot join the queue twice', async () => {
  const result = await ctx.gql(JOIN, { input: { serviceId, customer: { name: 'Repeat', phone: '+201000000501' } } });
  assert.match(result.errors[0].message, /already in the queue/i);
});
