import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: false });
  const logger = new Logger('Bootstrap');

  app.setGlobalPrefix('api');

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(cookieParser());

  const origins = (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map(s => s.trim());
  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Idempotency-Key'],
  });

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: false, // permissive for v1; tighten later
  }));
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle('GlimmoraLife API')
    .setDescription('Backend for the GlimmoraLife insurance workflow platform.')
    .setVersion('0.1.0')
    .addBearerAuth()
    .addTag('health',       'Service liveness + Postgres reachability')
    .addTag('auth',         'Signup, login, OTP, password reset, refresh token rotation')
    .addTag('applications', 'Insurance application lifecycle — create, list, decide, advance, request docs')
    .addTag('agent',        'Agent / broker workspace — proposals, customer book, document uploads')
    .addTag('ops',          'Operations — intake validation, queue, routing, missing docs, SLA tracking')
    .addTag('medical',      'Medical reviewer — case queue, notes, doc requests, AI/heuristic medical summary')
    .addTag('underwriter',  'Underwriter — queue, decisions (approve/reject/refer), risk summary, decision history')
    .addTag('manager',      'Manager — workload, queue overview, SLA bottlenecks, reassignment, referred-case decisions')
    .addTag('admin',        'Admin — user CRUD, RBAC role permissions, audit log search')
    .addTag('plans',        'Insurance plan catalog — public list/get, admin-only create/update/delete')
    .addTag('ai',           'Streaming AI assistants — customer/agent chat, underwriter copilot (Anthropic Claude)')
    .addTag('claims',       'Claims lifecycle — file, validate, decide, doc requests, notes (replaces frontend localStorage)')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = parseInt(process.env.PORT ?? '3001', 10);
  await app.listen(port);
  logger.log(`API listening on http://localhost:${port}/api`);
  logger.log(`Swagger UI:    http://localhost:${port}/docs`);
}

bootstrap();
