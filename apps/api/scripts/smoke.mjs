/**
 * Smoke test against a real database: boots the built API, waits for /health,
 * then exercises the public GraphQL surface the website uses - catalogue,
 * generated availability, and one real booking.
 */
const base = process.env.SMOKE_URL ?? 'http://127.0.0.1:4010';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function gql(query, variables = {}) {
  const response = await fetch(`${base}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data;
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`${base}/health`);
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(1000);
  }
  throw new Error('API did not become healthy');
}

const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

await waitForHealth();
console.log('health ok');

const { services } = await gql('{ services { id name } }');
if (!services.length) throw new Error('no services seeded');
console.log(`services: ${services.length}`);

const { providers } = await gql('{ providers { id name services { id } } }');
const provider = providers.find((p) => p.services.length > 0);
if (!provider) throw new Error('no provider with services');
const serviceId = provider.services[0].id;
console.log(`provider: ${provider.name}`);

const { availableSlots } = await gql(
  `query($p: ID!, $s: ID!, $d: String!) { availableSlots(providerId: $p, serviceId: $s, date: $d) { startsAt available } }`,
  { p: provider.id, s: serviceId, d: tomorrow },
);
const slot = availableSlots.find((s) => s.available);
if (!slot) throw new Error(`no available slot on ${tomorrow}`);
console.log(`slots: ${availableSlots.length}, first open ${slot.startsAt}`);

const booked = await gql(
  `mutation($input: BookAppointmentInput!) { bookAppointment(input: $input) { id startsAt status } }`,
  {
    input: {
      providerId: provider.id,
      serviceId,
      startsAt: slot.startsAt,
      idempotencyKey: `smoke-${Date.now()}`,
      customer: { name: 'Smoke Test', phone: `+2010${Date.now().toString().slice(-8)}` },
    },
  },
);
if (booked.bookAppointment.status !== 'BOOKED') throw new Error('booking did not stick');
console.log(`booked ${booked.bookAppointment.id} at ${booked.bookAppointment.startsAt}`);

const again = await gql(
  `query($p: ID!, $s: ID!, $d: String!) { availableSlots(providerId: $p, serviceId: $s, date: $d) { startsAt available } }`,
  { p: provider.id, s: serviceId, d: tomorrow },
);
const nowTaken = again.availableSlots.find((s) => s.startsAt === slot.startsAt);
if (nowTaken.available) throw new Error('slot still offered after booking');
console.log('slot correctly closed after booking');
console.log('SMOKE OK');
