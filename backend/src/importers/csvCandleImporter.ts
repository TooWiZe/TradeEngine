import type { Candle } from '../types/engine.js';
import { assertNoCredentialData, validateCandles } from './candleValidator.js';

const EXPECTED_COLUMNS = ['timestamp', 'open', 'high', 'low', 'close', 'volume'];

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = '';
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

export function importCsvCandles(csvText: string): {
  candles: Candle[];
  firstTimestamp: string;
  lastTimestamp: string;
} {
  if (!csvText.trim()) {
    throw new Error('Historical candle import rejected: empty files are not allowed.');
  }

  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const [headerLine, ...dataLines] = lines;
  const headers = parseCsvLine(headerLine).map((header) => header.toLowerCase());
  assertNoCredentialData(headers);
  const missingColumn = EXPECTED_COLUMNS.find((column) => !headers.includes(column));

  if (missingColumn) {
    throw new Error(`CSV import rejected: missing required column ${missingColumn}.`);
  }

  const rows = dataLines.map((line) => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
  });

  // Historical data import is for simulation/backtesting only.
  return validateCandles(rows);
}
