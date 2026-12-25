import { strict as assert } from 'node:assert';
import { after, before, test } from 'node:test';
import { RedisPubSub } from '../src/redis/redis-pubsub';
import { boot, createClinic, resetDatabase, TestContext } from './helpers';

let ctx: TestContext;
let serviceId: string;

before(async () => {
  ctx = await boot();
  await resetDatabase(ctx.prisma);
  const { service } = await createClinic(ctx.prisma, 30, 0);
  serviceId = service.id;
});

after(async () => {
  await ctx.close();
});

test('a queue change reaches a separate redis subscriber (the realtime path)', async () => {
  const pubsub = new RedisPubSub(process.env.REDIS_URL!);
  const received: any[] = [];
  const id = await pubsub.subscribe('queue.changed', (payload) => received.push(payload));

  const result = await ctx.gql(
    `mutation Join($input: JoinQueueInput!) { joinQueue(input: $input) { id position } }`,
    { input: { serviceId, customer: { name: 'Live Customer', phone: '+201000000600' } } },
  );
  assert.ok(result.data?.joinQueue, JSON.stringify(result.errors));

  for (let attempt = 0; attempt < 50 && received.length === 0; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  await pubsub.unsubscribe(id);
  await pubsub.close();

  assert.ok(received.length >= 1, 'subscriber should receive the queue event');
  const event = received[0].queueChanged;
  assert.equal(event.type, 'QUEUE_JOINED');
  assert.equal(event.snapshot.waiting.length, 1);
});
