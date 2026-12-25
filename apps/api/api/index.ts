import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import { AppModule } from '../src/app.module';

/**
 * Serverless entry point (Vercel). The Nest application is created once per
 * warm container and reused for every request; the first request in a cold
 * container pays the bootstrap cost.
 *
 * WebSocket subscriptions are disabled here because the platform does not keep
 * a socket open - the reception board falls back to short polling. Run the app
 * as a long-lived process (docker compose) for the push path.
 */
const server = express();
let bootstrapPromise: Promise<void> | null = null;

async function bootstrap() {
  const app = await NestFactory.create(AppModule, new ExpressAdapter(server), { logger: ['error'] });
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? '*').split(',').map((origin) => origin.trim()),
    credentials: true,
  });
  await app.init();
}

export default async function handler(req: any, res: any) {
  if (!bootstrapPromise) bootstrapPromise = bootstrap();
  await bootstrapPromise;
  server(req, res);
}
