import type { EvaluationReport, EvaluationRunResult, StrategyTuningNote } from '../types/engine.js';
import { EVALUATION_WARNING } from './evaluationRunner.js';

function csvEscape(value: string | number | undefined) {
  const text = value === undefined ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildEvaluationReport(
  evaluation: EvaluationRunResult,
  tuningNotes: StrategyTuningNote[]
): EvaluationReport {
  const comparison = evaluation.results[0];

  return {
    evaluationId: evaluation.evaluationId,
    datasetUsed: evaluation.datasetId ?? 'Mock candles',
    symbol: evaluation.symbol,
    timeframe: evaluation.timeframe,
    period: evaluation.period,
    strategyVersionsTested: evaluation.strategyIds,
    bestStrategy: evaluation.bestStrategy,
    worstStrategy: evaluation.worstStrategy,
    rankingTable: comparison?.ranking ?? [],
    summary: evaluation.summary,
    tuningNotes,
    simulationOnly: true,
    disclaimer: EVALUATION_WARNING,
    exportedAt: new Date().toISOString()
  };
}

export function buildEvaluationCsv(
  evaluation: EvaluationRunResult,
  tuningNotes: StrategyTuningNote[] = []
) {
  const rows = evaluation.results[0]?.ranking ?? [];
  const headers = [
    'strategyId',
    'strategyName',
    'version',
    'totalSignals',
    'winRate',
    'lossRate',
    'netProfitLoss',
    'profitFactor',
    'maxDrawdown',
    'averageWin',
    'averageLoss',
    'score',
    'ranking'
  ];

  const metadata = [
    ['evaluationId', evaluation.evaluationId],
    ['datasetUsed', evaluation.datasetId ?? 'Mock candles'],
    ['symbol', evaluation.symbol],
    ['timeframe', evaluation.timeframe],
    ['period', evaluation.period],
    ['bestStrategy', evaluation.bestStrategy],
    ['worstStrategy', evaluation.worstStrategy],
    ['simulationOnlyDisclaimer', EVALUATION_WARNING],
    []
  ];

  const metadataLines = metadata.map((row) => row.map((value) => csvEscape(value)).join(','));
  const resultLines = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) =>
      [
        row.strategyId,
        row.strategyName,
        row.version,
        row.totalSignals,
        row.winRate,
        row.lossRate,
        row.netProfitLoss,
        row.profitFactor,
        row.maxDrawdown,
        row.averageWin,
        row.averageLoss,
        row.score,
        row.ranking
      ]
        .map(csvEscape)
        .join(',')
    )
  ];

  const noteLines =
    tuningNotes.length > 0
      ? [
          [],
          ['tuningNoteId', 'strategyId', 'note', 'createdAt', 'createdBy'].map(csvEscape).join(','),
          ...tuningNotes.map((note) =>
            [note.id, note.strategyId, note.note, note.createdAt, note.createdBy]
              .map(csvEscape)
              .join(',')
          )
        ]
      : [];

  return [...metadataLines, ...resultLines, ...noteLines].join('\n');
}
