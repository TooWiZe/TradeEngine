import type { Candle } from '../types/engine.js';

export type CandleValidationResult = {
  candles: Candle[];
  firstTimestamp: string;
  lastTimestamp: string;
};

const REQUIRED_FIELDS = ['timestamp', 'open', 'high', 'low', 'close', 'volume'] as const;
const CREDENTIAL_PATTERN =
  /(api[_-]?key|secret|access[_-]?token|refresh[_-]?token|private[_-]?key|credential|password|bearer\s+[a-z0-9._-]+)/i;

export function assertNoCredentialData(input: unknown) {
  const visited = new Set<unknown>();

  function inspect(value: unknown, path: string): void {
    if (typeof value === 'string') {
      if (CREDENTIAL_PATTERN.test(value)) {
        throw new Error(`Historical import rejected: credential-like data found at ${path}.`);
      }
      return;
    }

    if (!value || typeof value !== 'object') return;
    if (visited.has(value)) return;
    visited.add(value);

    for (const [key, nestedValue] of Object.entries(value)) {
      if (CREDENTIAL_PATTERN.test(key)) {
        throw new Error(`Historical import rejected: credential-like field "${key}" is not allowed.`);
      }
      inspect(nestedValue, `${path}.${key}`);
    }
  }

  inspect(input, '$');
}

function parseNumber(value: unknown, field: string, rowNumber: number) {
  if (value === null || value === undefined || value === '') {
    throw new Error(`Row ${rowNumber}: ${field} is required and must be numeric.`);
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Row ${rowNumber}: ${field} must be numeric.`);
  }

  return parsed;
}

function parseTimestamp(value: unknown, rowNumber: number) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Row ${rowNumber}: timestamp is required.`);
  }

  const timestamp = value.trim();
  const time = Date.parse(timestamp);
  if (Number.isNaN(time)) {
    throw new Error(`Row ${rowNumber}: timestamp must be a valid date/time string.`);
  }

  return { timestamp, time };
}

export function validateCandles(input: unknown[]): CandleValidationResult {
  if (!Array.isArray(input) || input.length === 0) {
    throw new Error('Historical candle import rejected: empty files are not allowed.');
  }

  assertNoCredentialData(input);

  const candles = input.map((row, index) => {
    const rowNumber = index + 1;
    if (!row || typeof row !== 'object') {
      throw new Error(`Row ${rowNumber}: candle must be an object.`);
    }

    const record = row as Record<string, unknown>;
    for (const field of REQUIRED_FIELDS) {
      if (!(field in record)) {
        throw new Error(`Row ${rowNumber}: missing required field ${field}.`);
      }
    }

    const { timestamp, time } = parseTimestamp(record.timestamp, rowNumber);
    const open = parseNumber(record.open, 'open', rowNumber);
    const high = parseNumber(record.high, 'high', rowNumber);
    const low = parseNumber(record.low, 'low', rowNumber);
    const close = parseNumber(record.close, 'close', rowNumber);
    const volume = parseNumber(record.volume, 'volume', rowNumber);

    if (high < open || high < close || high < low) {
      throw new Error(`Row ${rowNumber}: high must be greater than or equal to open, close, and low.`);
    }

    if (low > open || low > close || low > high) {
      throw new Error(`Row ${rowNumber}: low must be less than or equal to open, close, and high.`);
    }

    if (volume < 0) {
      throw new Error(`Row ${rowNumber}: volume must be zero or greater.`);
    }

    return {
      candle: { timestamp, open, high, low, close, volume },
      time
    };
  });

  for (let index = 1; index < candles.length; index += 1) {
    if (candles[index].time < candles[index - 1].time) {
      throw new Error(`Row ${index + 1}: candles must be sorted by timestamp ascending.`);
    }
  }

  if (candles.length < 30) {
    throw new Error('Historical candle import rejected: at least 30 valid candles are required.');
  }

  const normalizedCandles = candles.map(({ candle }) => candle);

  return {
    candles: normalizedCandles,
    firstTimestamp: normalizedCandles[0].timestamp,
    lastTimestamp: normalizedCandles[normalizedCandles.length - 1].timestamp
  };
}
