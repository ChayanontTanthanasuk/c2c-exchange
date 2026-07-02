import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { env } from '../config/env';

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // Known operational error — safe to expose message to client
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Unexpected error — log full details, return generic message
  console.error('[Unhandled Error]', err);

  res.status(500).json({
    error: 'Internal server error',
    ...(env.nodeEnv === 'development' && { detail: String(err) }),
  });
}
