import type { ErrorRequestHandler } from 'express';
import { HttpError } from './httpError.js';
import { addAuditLog } from '../audit/auditLogger.js';

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  const statusCode = error instanceof HttpError ? error.statusCode : 500;
  const message = error instanceof Error ? error.message : 'Unexpected server error';

  addAuditLog({
    type: 'error',
    symbol: 'ENGINE',
    event: 'Error',
    details: `${request.method} ${request.path}: ${message}`,
    status: 'error'
  });

  response.status(statusCode).json({
    success: false,
    error: message,
    timestamp: new Date().toISOString()
  });
};
