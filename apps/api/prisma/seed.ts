import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { DateTime } from 'luxon';

const prisma = new PrismaClient();
const TZ = process.env.BUSINESS_TZ ?? 'Africa/Cairo';

async function main() {
  const password = process.env.SEED_PASSWORD ?? 'QueueDemo123!';
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email: 'owner@puresmile.clinic' },
    update: {},
    create: { email: 'owner@puresmile.clinic', name: 'Dr. Nour El-Sayed', passwordHash, role: 'OWNER' },
  });
  await prisma.user.upsert({
    where: { email: 'reception@puresmile.clinic' },
    update: {},
    create: { email: 'reception@puresmile.clinic', name: 'Mona Reception', passwordHash, role: 'STAFF' },
  });

  const serviceSpecs = [
    { name: 'General Dentistry', durationMin: 45, bufferMin: 15, priceCents: 45000, description: 'Complete care for a healthy smile.' },
    { name: 'Dental Implants', durationMin: 90, bufferMin: 15, priceCents: 320000, description: 'Permanent solutions for missing teeth.' },
    { name: 'Cosmetic Dentistry', durationMin: 60, bufferMin: 15, priceCents: 180000, description: 'Enhance your smile with confidence.' },
    { name: 'Orthodontics', durationMin: 60, bufferMin: 10, priceCents: 150000, description: 'Straighten your smile beautifully.' },
    { name: 'Hygiene & Whitening', durationMin: 30, bufferMin: 10, priceCents: 70000, description: 'A brighter, fresher smile in one visit.' },
  ];

  const services = [] as { id: string; name: string }[];
  for (const spec of serviceSpecs) {
    const existing = await prisma.service.findFirst({ where: { name: spec.name } });
    const service = existing
      ? await prisma.service.update({ where: { id: existing.id }, data: spec })
      : await prisma.service.create({ data: spec });
    services.push(service);
  }

  const providerSpecs = [
    { name: 'Dr. Nour El-Sayed', title: 'General Dentist', color: '#1F3A2E', services: ['General Dentistry', 'Hygiene & Whitening'] },
    { name: 'Dr. Karim Adel', title: 'Implantologist', color: '#3C5A48', services: ['Dental Implants', 'General Dentistry'] },
    { name: 'Dr. Salma Fathy', title: 'Cosmetic Dentist', color: '#8A6A3B', services: ['Cosmetic Dentistry', 'Hygiene & Whitening'] },
    { name: 'Dr. Youssef Hany', title: 'Orthodontist', color: '#4B4A45', services: ['Orthodontics', 'General Dentistry'] },
  ];

  const providers = [] as { id: string; name: string }[];
  for (const spec of providerSpecs) {
    const existing = await prisma.provider.findFirst({ where: { name: spec.name } });
    const provider = existing
      ? await prisma.provider.update({ where: { id: existing.id }, data: { title: spec.title, color: spec.color } })
      : await prisma.provider.create({ data: { name: spec.name, title: spec.title, color: spec.color } });

    providers.push(provider);

    await prisma.providerService.deleteMany({ where: { providerId: provider.id } });
    for (const serviceName of spec.services) {
      const service = services.find((s) => s.name === serviceName)!;
      await prisma.providerService.create({ data: { providerId: provider.id, serviceId: service.id } });
    }

    // Monday to Saturday, 10:00 - 19:00. Sunday closed.
    await prisma.availabilityRule.deleteMany({ where: { providerId: provider.id } });
    for (const weekday of [1, 2, 3, 4, 5, 6]) {
      await prisma.availabilityRule.create({
        data: { providerId: provider.id, weekday, startMin: 10 * 60, endMin: 19 * 60 },
      });
    }
  }

  // A long lunch break for one provider next week, to show per-date exceptions.
  const nextWeek = DateTime.now().setZone(TZ).plus({ days: 7 }).startOf('day');
  await prisma.availabilityException.deleteMany({ where: { providerId: providers[0].id, date: nextWeek.toUTC().toJSDate() } });
  await prisma.availabilityException.create({
    data: {
      providerId: providers[0].id,
      date: nextWeek.toUTC().toJSDate(),
      kind: 'TIME_OFF',
      startMin: 13 * 60,
      endMin: 15 * 60,
      note: 'Implant surgery block',
    },
  });

  const today = DateTime.now().setZone(TZ).startOf('day');
  const customers = [
    { name: 'Hana Mostafa', phone: '+201000000001' },
    { name: 'Omar Sabry', phone: '+201000000002' },
    { name: 'Layla Ibrahim', phone: '+201000000003' },
  ];
  for (const customer of customers) {
    await prisma.customer.upsert({ where: { phone: customer.phone }, update: {}, create: customer });
  }

  // Two appointments already on the books today, one walk-in waiting.
  const firstCustomer = await prisma.customer.findUniqueOrThrow({ where: { phone: '+201000000001' } });
  const secondCustomer = await prisma.customer.findUniqueOrThrow({ where: { phone: '+201000000002' } });
  const thirdCustomer = await prisma.customer.findUniqueOrThrow({ where: { phone: '+201000000003' } });

  const slots = [10 * 60, 12 * 60].map((minutes) => today.plus({ minutes }));
  for (const [index, start] of slots.entries()) {
    const service = services[index % services.length];
    const provider = providers[index % providers.length];
    const existing = await prisma.appointment.findFirst({ where: { providerId: provider.id, startsAt: start.toUTC().toJSDate() } });
    if (!existing) {
      await prisma.appointment.create({
        data: {
          providerId: provider.id,
          serviceId: service.id,
          customerId: index === 0 ? firstCustomer.id : secondCustomer.id,
          startsAt: start.toUTC().toJSDate(),
          endsAt: start.plus({ minutes: 45 }).toUTC().toJSDate(),
          priceCents: 45000,
        },
      });
    }
  }

  const waitingAlready = await prisma.queueEntry.findFirst({ where: { customerId: thirdCustomer.id, status: 'WAITING' } });
  if (!waitingAlready) {
    await prisma.queueEntry.create({
      data: {
        customerId: thirdCustomer.id,
        serviceId: services[0].id,
        position: 1,
        estimatedWaitMin: 20,
      },
    });
  }

  console.log('Seed complete');
  console.log(`Owner login: owner@puresmile.clinic / ${password}`);
  console.log(`Reception login: reception@puresmile.clinic / ${password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
