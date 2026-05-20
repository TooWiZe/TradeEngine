import cors from 'cors';
import express from 'express';
import { serverConfig } from './config/engineConfig.js';
import { addAuditLog } from './audit/auditLogger.js';
import { engineRoutes } from './routes/engineRoutes.js';
import { evaluationRoutes } from './routes/evaluationRoutes.js';
import { historicalDataRoutes } from './routes/historicalDataRoutes.js';
import { healthRoutes } from './routes/healthRoutes.js';
import { marketDataRoutes } from './routes/marketDataRoutes.js';
import { strategyRoutes } from './routes/strategyRoutes.js';
import { studyRoutes } from './routes/studyRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || serverConfig.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      addAuditLog({
        type: 'cors',
        symbol: 'ENGINE',
        event: 'CORS blocked',
        details: `Blocked origin: ${origin}`,
        status: 'blocked'
      });
      callback(new Error('CORS origin is not allowed for this local simulation backend.'));
    }
  })
);

app.use(express.json({ limit: '5mb' }));

app.use('/api', healthRoutes);
app.use('/api', historicalDataRoutes);
app.use('/api', strategyRoutes);
app.use('/api', evaluationRoutes);
app.use('/api', studyRoutes);
app.use('/api', marketDataRoutes);
app.use('/api', engineRoutes);

app.use(errorHandler);
