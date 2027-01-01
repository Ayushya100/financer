import { bootstrapHttpApp } from '@org/common';
import { AppModule } from './app/app.module';

void bootstrapHttpApp(AppModule, {
  serviceName: 'finance-api',
  port: Number(process.env.PORT ?? 3002),
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim()),
  jsonBodyLimit: process.env.PAYLOAD_SIZE_LIMIT ?? '1mb',
  formBodyLimit: process.env.URL_PAYLOAD_LIMIT ?? '64kb',
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 300_000),
    limit: Number(process.env.RATE_LIMIT_MAX ?? 1000),
  },
  enableSwagger: process.env.NODE_ENV !== 'production',
  openApiSpecPath: process.env.OPENAPI_SPEC_PATH,
  startupHealthCheck: {
    path: '/health',
    attempts: 3,
    timeoutMs: 2000,
  },
}).catch((err: unknown) => {
  console.error('finance-api startup failed', err);
  process.exitCode = 1;
});
