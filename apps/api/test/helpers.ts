import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DateTime } from 'luxon';
import * as bcrypt from 'bcryptjs';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

process.env.DATABASE_URL ??= 'postgresql://postgres@127.0.0.1:5433/queue_test?schema=public';
process.env.REDIS_URL ??= 'redis://127.0.0.1:6380';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret';
process.env.BUSINESS_TZ ??= 'Africa/Cairo';
process.env.SLOT_LOCK_ENABLED ??= 'true';

export const TZ = process.env.BUSINESS_TZ!;

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
  baseUrl: string;
  gql: (query: string, variables?: Record<string, unknown>, token?: string) => Promise<any>;
  login: (email: string, password: string) => Promise<string>;
  close: () => Promise<void>;
}

export async function boot(): Promise<TestContext> {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  await app.listen(0);
  const url = await app.getUrl();
  const baseUrl = url.replace('[::1]', '127.0.0.1');
  const prisma = app.get(PrismaService);

  const gql = async (query: string, variables: Record<string, unknown> = {}, token?: string) => {
    const response = await fetch(`${baseUrl}/graphql`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });
    const body = await response.json();
    if (!body.data && body.errors) {
      console.error('GraphQL error:', JSON.stringify(body.errors, null, 2));
    }
    return body;
  };

  const login = async (email: string, password: string) => {
    const result = await gql(
      `mutation Login($email: String!, $password: String!) {
        login(email: $email, password: $password) { accessToken }
      }`,
      { email, password },
    );
    return result.data.login.accessToken as string;
  };

  return { app, prisma, baseUrl, gql, login, close: () => app.close() };
}

export async function resetDatabase(prisma: PrismaService) {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE "Notification", "QueueEntry", "Appointment", "Customer",
      "AvailabilityException", "AvailabilityRule", "ProviderService",
      "Service", "Provider", "User" RESTART IDENTITY CASCADE;
  `);
}

export async function createStaffUser(prisma: PrismaService, email = 'owner@test.local', role: 'OWNER' | 'STAFF' = 'OWNER') {
  const passwordHash = await bcrypt.hash('TestPass123!', 4);
  return prisma.user.create({ data: { email, name: 'Test Owner', passwordHash, role } });
}

/** A provider open every day 09:00-18:00 that offers one service. */
export async function createClinic(prisma: PrismaService, durationMin = 45, bufferMin = 15) {
  const service = await prisma.service.create({
    data: { name: 'Test Consultation', durationMin, bufferMin, priceCents: 50000 },
  });
  const provider = await prisma.provider.create({
    data: { name: 'Dr. Test', title: 'Tester', services: { create: { serviceId: service.id } } },
  });
  for (const weekday of [0, 1, 2, 3, 4, 5, 6]) {
    await prisma.availabilityRule.create({
      data: { providerId: provider.id, weekday, startMin: 9 * 60, endMin: 18 * 60 },
    });
  }
  return { service, provider };
}

export function tomorrowISO(): string {
  return DateTime.now().setZone(TZ).plus({ days: 1 }).toISODate()!;
}

export const BOOK_APPOINTMENT = `
  mutation Book($input: BookAppointmentInput!) {
    bookAppointment(input: $input) {
      id
      startsAt
      status
      customer { name phone }
      provider { name }
      service { name }
    }
  }
`;
