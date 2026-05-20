import path from 'node:path';
import type {
  Candle,
  HistoricalDataset,
  HistoricalDatasetPreview,
  HistoricalImportResult
} from '../types/engine.js';
import { importJsonCandles } from '../importers/jsonCandleImporter.js';
import { importCsvCandles } from '../importers/csvCandleImporter.js';
import { assertNoCredentialData } from '../importers/candleValidator.js';

type StoredDataset = HistoricalDataset & {
  candles: Candle[];
};

const datasets = new Map<string, StoredDataset>();
const SUPPORTED_FILE_TYPES = new Set(['.json', '.csv']);

function createDatasetId() {
  return `DATASET-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function toMetadata(dataset: StoredDataset): HistoricalDataset {
  const { candles: _candles, ...metadata } = dataset;
  return metadata;
}

export function importHistoricalJsonDataset(input: {
  symbol: string;
  timeframe: string;
  candles: unknown;
}): HistoricalImportResult {
  assertNoCredentialData(input);
  const symbol = input.symbol?.trim();
  const timeframe = input.timeframe?.trim();

  if (!symbol || !timeframe) {
    throw new Error('symbol and timeframe are required for historical imports.');
  }

  // Historical data import is for simulation/backtesting only.
  const result = importJsonCandles(input.candles);
  const datasetId = createDatasetId();
  const importedAt = new Date().toISOString();

  const dataset: StoredDataset = {
    datasetId,
    symbol,
    timeframe,
    candleCount: result.candles.length,
    firstTimestamp: result.firstTimestamp,
    lastTimestamp: result.lastTimestamp,
    importedAt,
    status: 'IMPORTED',
    candles: result.candles
  };

  datasets.set(datasetId, dataset);

  return toMetadata(dataset);
}

export function importHistoricalFile(input: {
  filename: string;
  symbol: string;
  timeframe: string;
  contents: string;
}): HistoricalImportResult {
  assertNoCredentialData(input);
  const extension = path.extname(input.filename).toLowerCase();
  if (!SUPPORTED_FILE_TYPES.has(extension)) {
    throw new Error('Historical import rejected: unknown file type.');
  }

  const parsed =
    extension === '.json'
      ? importJsonCandles(JSON.parse(input.contents) as unknown)
      : importCsvCandles(input.contents);

  const datasetId = createDatasetId();
  const importedAt = new Date().toISOString();
  const dataset: StoredDataset = {
    datasetId,
    symbol: input.symbol,
    timeframe: input.timeframe,
    candleCount: parsed.candles.length,
    firstTimestamp: parsed.firstTimestamp,
    lastTimestamp: parsed.lastTimestamp,
    importedAt,
    status: 'IMPORTED',
    candles: parsed.candles
  };

  datasets.set(datasetId, dataset);
  return toMetadata(dataset);
}

export function listHistoricalDatasets(): HistoricalDataset[] {
  return Array.from(datasets.values()).map(toMetadata);
}

export function getHistoricalDataset(datasetId: string): StoredDataset | undefined {
  return datasets.get(datasetId);
}

export function getHistoricalDatasetPreview(datasetId: string): HistoricalDatasetPreview | undefined {
  const dataset = datasets.get(datasetId);
  if (!dataset) return undefined;

  return {
    ...toMetadata(dataset),
    preview: {
      first: dataset.candles.slice(0, 5),
      last: dataset.candles.slice(-5)
    }
  };
}

export function deleteHistoricalDataset(datasetId: string): boolean {
  return datasets.delete(datasetId);
}
