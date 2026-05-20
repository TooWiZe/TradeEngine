import { Router } from 'express';
import { engineConfig } from '../config/engineConfig.js';
import { addAuditLog } from '../audit/auditLogger.js';

export const healthRoutes = Router();

healthRoutes.get('/health', (_request, response) => {
  addAuditLog({
    type: 'system',
    symbol: 'ENGINE',
    event: 'Health check',
    details: 'Backend health endpoint checked.',
    status: 'success'
  });

  response.json({
    success: true,
    status: 'OK',
    engineMode: engineConfig.engineMode,
    engineStatus: engineConfig.engineStatus,
    timestamp: new Date().toISOString()
  });
});
