import { readFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { resolve } from 'node:path';
import {
  Logger,
  RequestMethod,
  ValidationPipe,
  type Type
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import type { Store } from 'express-rate-limit';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import * as OpenApiValidator from 'express-openapi-validator';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import YAML from 'yaml';

import { HttpExceptionFilter } from './http-exception.filter';
import {
  requestContextMiddleware,
  type ContextRequest
} from './request-context';

export interface BootstrapOptions {
  serviceName: string;
  port: number;
  host?: string;

  /** Explicit browser origins, for example ['http://localhost:4200']. */
  corsOrigins: string[];

  jsonBodyLimit?: string;
  formBodyLimit?: string;

  rateLimit?: {
    windowMs: number;
    limit: number;
    /** Supply a Redis-backed store when running multiple replicas. */
    store?: Store;
  }

  /** Set only when cookies are used. The cookie issuer sets cookie flags. */
  cookieSecret?: string;

  /**
   * Number of trusted reverse proxies. Leave at zero when directly exposed.
   * Configure the proxy to overwrite incoming X-Forwarded-* headers.
   */
  trustedProxyHops?: number;

  /**
   * Swagger is enabled when true. Restrict access at the gateway in
   * production; Swagger routes are outside Nest controller guards.
   */
  enableSwagger?: boolean;

   /**
   * A reviewed YAML contract. When supplied, request and JSON response
   * validation are enabled against this exact file.
   */
  openApiSpecPath?: string;

  /** Explicit public assets directory, if this service has one. */
  publicAssetsDir?: string;

  /** Optional application setup, such as i18n initialization. */
  beforeListen?: (app: NestExpressApplication) => Promise<void> | void;

  /** Optional local HTTP health probe after listen. */
  startupHealthCheck?: {
    path: string;
    attempts?: number;
    timeoutMs?: number;
  };
}

function validateOptions(options: BootstrapOptions): void {
  if (!options.serviceName.trim()) {
    throw new Error('serviceName is required');
  }
  
  if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
    throw new Error('port must be between 1 and 65535');
  }

  if (options.corsOrigins.length === 0) {
    throw new Error('At least one CORS origin is required');
  }

  if (
    options.corsOrigins.some(
      (origin) => origin === '*' || !/^https?:\/\/[^/]+$/.test(origin)
    )
  ) {
    throw new Error('CORS origins must be explicit HTTP(S) origins');
  }

  if (
    options.cookieSecret !== undefined &&
    options.cookieSecret.length < 32
  ) {
    throw new Error('cookieSecret must be at least 32 characters long');
  }

  if (
    options.trustedProxyHops !== undefined &&
    (!Number.isInteger(options.trustedProxyHops) || options.trustedProxyHops < 0)
  ) {
    throw new Error('trustedProxyHops must be a non-negative integer');
  }

  if (
    options.rateLimit &&
    (
      !Number.isInteger(options.rateLimit.windowMs) ||
      options.rateLimit.windowMs < 1 ||
      !Number.isInteger(options.rateLimit.limit) ||
      options.rateLimit.limit < 1
    )
  ) {
    throw new Error('rateLimit settings must be positive integers');
  }
}

function requestLogger(
  serviceName: string,
  logger: Logger,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    const contextReq = req as ContextRequest;

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;

      // Do not log URL query strings, bodies, cookies, or Authorization.
      logger.log(
        JSON.stringify({
          service: serviceName,
          requestId: contextReq.requestId,
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs),
        })
      );
    });

    next();
  };
}

async function checkLocalHealth(
  port: number,
  config: NonNullable<BootstrapOptions['startupHealthCheck']>
): Promise<void> {
  const attempts = config.attempts ?? 3;
  const timeoutMs = config.timeoutMs ?? 2000;

  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(
        `http://127.0.0.1:${port}${config.path}`,
        { signal: AbortSignal.timeout(timeoutMs) }
      );

      if (response.ok) return;
      lastError = new Error(`Health endpoint returned status ${response.status}`);
    } catch(err) {
      lastError = err;
    }

    if (attempt < attempts) {
      await new Promise((done) => setTimeout(done, 250));
    }
  }

  throw new Error('Startup health check failed', { cause: lastError });
}

export async function bootstrapHttpApp(
  rootModule: Type<unknown>,
  options: BootstrapOptions,
): Promise<NestExpressApplication> {
  validateOptions(options);

  const logger = new Logger(options.serviceName);
  const app = await NestFactory.create<NestExpressApplication>(
    rootModule,
    { bodyParser: false }
  );

  try {
    app.set('trust proxy', options.trustedProxyHops ?? 0);

    // Register these before parsers and routes so early responses also get
    // headers and a request ID.
    app.use(
      helmet({
        contentSecurityPolicy: {
          useDefaults: true,
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            baseUri: ["'self'"],
          },
        },
        crossOriginOpenerPolicy: {
          policy: 'same-origin',
        },
        crossOriginResourcePolicy: {
          policy: 'same-origin',
        },
        strictTransportSecurity:
          process.env.NODE_ENV === 'production'
            ? { maxAge: 31_536_000, includeSubDomains: true }
            : false,
        referrerPolicy: { policy: 'no-referrer' },
      })
    );

    // Request Context Middleware
    app.use(requestContextMiddleware);
    app.use(requestLogger(options.serviceName, logger));

    // CORS Middleware
    app.enableCors({
      origin: options.corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept',
        'Origin',
        'X-Request-Id',
        'X-Correlation-Id',
        'X-Client-Id',
      ],
      maxAge: 300,
    });

    const limiter = options.rateLimit ?? {
      windowMs: 5 * 60_000,
      limit: 1000,
    };

    // Rate Limiter Middleware
    app.use(
      rateLimit({
        windowMs: limiter.windowMs,
        limit: limiter.limit,
        store: limiter.store,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        skip: (req) => req.path === '/health',
        handler: (req, res) => {
          res.status(429).json({
            statusCode: 429,
            message: 'Too many requests',
            requestId: (req as ContextRequest).requestId,
          });
        },
      })
    );

    // Disabling Nest's default parser above makes these limits authoritative.
    app.use(express.json({ limit: options.jsonBodyLimit ?? '1mb' }));
    app.use(
      express.urlencoded({
        limit: options.formBodyLimit ?? '64kb',
        extended: false,
      })
    );

    if (options.cookieSecret) {
      app.use(cookieParser(options.cookieSecret));
    }

    // Compression Middleware
    app.use(
      compression({
        threshold: 1024,
        filter: (req, res) => {
          // Avoid compressing authenticated or cookie-based responses.
          if (
            req.headers.authorization ||
            req.headers.cookie ||
            req.headers['x-no-compression'] ||
            res.getHeader('set-cookie')
          ) {
            return false;
          }
          return compression.filter(req, res);
        },
      })
    );

    if (options.publicAssetsDir) {
      app.useStaticAssets(resolve(options.publicAssetsDir), {
        prefix: '/public',
      });
    }

    // Validation Pipe Middleware
    app.setGlobalPrefix('api/v1', {
      exclude: [{ path: 'health', method: RequestMethod.GET }],
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
        validationError: {
          target: false,
          value: false,
        },
      })
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.enableShutdownHooks();

    let apiDocument: OpenAPIObject | undefined;

    // Open API Spec
    if (options.openApiSpecPath) {
      const path = resolve(options.openApiSpecPath);
      apiDocument = YAML.parse(
        readFileSync(path, 'utf8')
      ) as OpenAPIObject;

      // The YAML paths must match the real /api/v1 routes. Body parsers
      // must run before this middleware.
      app.use(
        OpenApiValidator.middleware({
          apiSpec: path,
          validateRequests: true,
          validateResponses: true,
          ignorePaths: /^\/(?:health|api-docs(?:[-/]|$))/,
        })
      );
    }

    // Swagger
    if (options.enableSwagger) {
      apiDocument ??= SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle(options.serviceName)
          .setVersion('1.0')
          .addBearerAuth()
          .build()
      );

      SwaggerModule.setup('api-docs', app, apiDocument, {
        swaggerOptions: { persistAuthorization: false },
      });
    }

    await options.beforeListen?.(app);
    await app.init();

    // Covers errors raised by Express middleware, including the optional
    // OpenAPI validator. Nest route errors use HttpExceptionFilter.
    app.use(
      (
        error: unknown,
        req: ContextRequest,
        res: Response,
        _next: NextFunction
      ) => {
        const candidate =
          typeof error === 'object' && error !== null
            ? (error as { status?: unknown }).status
            : undefined;

        const status =
          typeof candidate === 'number' &&
          candidate >= 400 &&
          candidate < 500
            ? candidate
            : 500;

        logger.error(
          `Middleware error; requestId=${req.requestId}`,
          error instanceof Error ? error.stack : String(error)
        );

        res.status(status).json({
          statusCode: status,
          message:
            status === 500
              ? 'Internal server error'
              : 'Invalid request',
          requestId: req.requestId,
        });
      }
    );

    await app.listen(options.port, options.host ?? '0.0.0.0');

    if (options.startupHealthCheck) {
      await checkLocalHealth(options.port, options.startupHealthCheck);
    }

    // Retain the readiness behavior expected by your existing Nx targets.
    if (process.env.NX_READY_SIGNAL_SOCKET) {
      try {
        const load = new Function('s', 'return import(s)') as (
          name: string,
        ) => Promise<{ emitReadySignal(server: unknown): boolean }>;

        (await load('@nx/js/ready-signal')).emitReadySignal(
          app.getHttpServer()
        );
      } catch(err) {
        logger.warn(`Nx readiness signal failed: ${String(err)}`);
      }
    }

    logger.log(
      `Listening on ${options.host ?? '0.0.0.0'}:${options.port};` +
        `host=${hostname()}; uptime=${Math.round(process.uptime())}s`
    );

    return app;
  } catch(err) {
    await app.close();
    throw err;
  }
}
