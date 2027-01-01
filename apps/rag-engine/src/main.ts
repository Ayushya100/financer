import { bootstrapHttpApp } from '@org/common';
import { AppModule } from './app/app.module';

void bootstrapHttpApp(AppModule, {
  serviceName: 'rag-engine',
  port: Number(process.env.PORT ?? 3003),
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim()),
  enableSwagger: process.env.NODE_ENV !== 'production',
  openApiSpecPath: process.env.OPENAPI_SPEC_PATH,
  startupHealthCheck: { path: '/health' },
}).catch((error: unknown) => {
  console.error('rag-engine startup failed', error);
  process.exitCode = 1;
});
