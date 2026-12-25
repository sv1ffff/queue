import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: { origin: true, credentials: true } });
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? '*').split(',').map((o) => o.trim()),
    credentials: true,
  });
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port, '0.0.0.0');
  Logger.log(`Queue API listening on port ${port}`, 'Bootstrap');
}

bootstrap();
