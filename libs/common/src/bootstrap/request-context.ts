import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export interface RequestContext {
  requestId: string;
}

export type ContextRequest = Request & {
  requestId?: string;
};

export const requestContext = new AsyncLocalStorage<RequestContext>();

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function requestContextMiddleware(
  req: ContextRequest,
  res: Response,
  next: NextFunction,
): void {
  const incomingId = req.header('x-request-id');

  // Accept a well-formed upstream ID for tracing. It is never an auth value.
  const requestId =
    incomingId && UUID_PATTERN.test(incomingId)
     ? incomingId
     : randomUUID();

  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  requestContext.run({ requestId }, next);
}
