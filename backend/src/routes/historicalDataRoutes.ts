import { Router } from 'express';
import { addAuditLog } from '../audit/auditLogger.js';
import {
  deleteHistoricalDataset,
  getHistoricalDatasetPreview,
  importHistoricalJsonDataset,
  listHistoricalDatasets
} from '../services/historicalDataService.js';
import { HttpError } from '../utils/httpError.js';

export const historicalDataRoutes = Router();

const CSV_TEMPLATE = `timestamp,open,high,low,close,volume
2026-05-20T09:00:00+08:00,3500000,3550000,3480000,3520000,12.45
`;

historicalDataRoutes.get('/historical/templates/csv', (_request, response) => {
  response
    .status(200)
    .type('text/csv')
    .setHeader('Content-Disposition', 'attachment; filename="historical-candles-template.csv"')
    .send(CSV_TEMPLATE);
});

historicalDataRoutes.post('/historical/import/json', (request, response) => {
  const { symbol, timeframe, candles } = request.body ?? {};

  try {
    const result = importHistoricalJsonDataset({ symbol, timeframe, candles });

    addAuditLog({
      type: 'historical-data',
      symbol: result.symbol,
      event: 'Historical JSON import',
      details: `Imported ${result.candleCount} candles for ${result.timeframe}. Historical data import is for simulation/backtesting only.`,
      status: 'success'
    });

    response.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Historical JSON import failed.';
    addAuditLog({
      type: 'historical-data',
      symbol: typeof symbol === 'string' ? symbol : 'ENGINE',
      event: 'Dataset validation failure',
      details: message,
      status: 'error'
    });

    throw new HttpError(400, message);
  }
});

historicalDataRoutes.get('/historical/datasets', (_request, response) => {
  const datasets = listHistoricalDatasets();

  addAuditLog({
    type: 'historical-data',
    symbol: 'ENGINE',
    event: 'Dataset list read',
    details: `Returned ${datasets.length} imported historical datasets.`,
    status: 'info'
  });

  response.json({ success: true, data: datasets });
});

historicalDataRoutes.get('/historical/datasets/:datasetId', (request, response) => {
  const preview = getHistoricalDatasetPreview(request.params.datasetId);
  if (!preview) {
    throw new HttpError(404, 'Historical dataset not found.');
  }

  addAuditLog({
    type: 'historical-data',
    symbol: preview.symbol,
    event: 'Dataset preview read',
    details: `Returned preview for ${preview.datasetId}; full candle data is not returned by default.`,
    status: 'info'
  });

  response.json({ success: true, data: preview });
});

historicalDataRoutes.delete('/historical/datasets/:datasetId', (request, response) => {
  const preview = getHistoricalDatasetPreview(request.params.datasetId);
  if (!preview) {
    throw new HttpError(404, 'Historical dataset not found.');
  }

  deleteHistoricalDataset(request.params.datasetId);

  addAuditLog({
    type: 'historical-data',
    symbol: preview.symbol,
    event: 'Dataset delete',
    details: `Deleted imported historical dataset ${preview.datasetId}.`,
    status: 'success'
  });

  response.json({ success: true, data: { datasetId: preview.datasetId, deleted: true } });
});
