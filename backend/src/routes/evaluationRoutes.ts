import { Router } from 'express';
import { addAuditLog } from '../audit/auditLogger.js';
import {
  buildEvaluationCsv,
  buildEvaluationReport
} from '../evaluation/evaluationReportService.js';
import { runEvaluation } from '../evaluation/evaluationRunner.js';
import {
  createTuningNote,
  deleteEvaluationResult,
  getEvaluationResult,
  getTuningNotes,
  listEvaluationResults,
  storeEvaluation
} from '../evaluation/evaluationStore.js';
import type { EvaluationRunRequest } from '../types/engine.js';
import { HttpError } from '../utils/httpError.js';

export const evaluationRoutes = Router();

function requireEvaluation(evaluationId: string) {
  const evaluation = getEvaluationResult(evaluationId);
  if (!evaluation) {
    throw new HttpError(404, 'Evaluation not found.');
  }

  return evaluation;
}

evaluationRoutes.post('/evaluations/run', (request, response) => {
  const input = (request.body ?? {}) as EvaluationRunRequest;
  const symbol = typeof input.symbol === 'string' && input.symbol.trim() ? input.symbol : 'BTC/PHP';

  addAuditLog({
    type: 'evaluation',
    symbol,
    event: 'Evaluation run started',
    details: `Started simulation-only evaluation using ${input.datasetId ? `dataset ${input.datasetId}` : 'mock candles'}.`,
    status: 'info'
  });

  try {
    const result = storeEvaluation(runEvaluation(input));

    addAuditLog({
      type: 'evaluation',
      symbol: result.symbol,
      event: 'Evaluation run completed',
      details: `Evaluation ${result.evaluationId} completed for ${result.strategyIds.length} strategies. Best: ${result.bestStrategy}. No real trades were placed.`,
      status: 'success'
    });

    response.json({ success: true, data: result });
  } catch (error) {
    addAuditLog({
      type: 'evaluation',
      symbol,
      event: 'Evaluation run failed',
      details: error instanceof Error ? error.message : 'Evaluation run failed.',
      status: 'error'
    });

    throw error;
  }
});

evaluationRoutes.get('/evaluations', (_request, response) => {
  const evaluations = listEvaluationResults().map((evaluation) => ({
    evaluationId: evaluation.evaluationId,
    symbol: evaluation.symbol,
    timeframe: evaluation.timeframe,
    period: evaluation.period,
    datasetId: evaluation.datasetId,
    strategyCount: evaluation.strategyIds.length,
    bestStrategy: evaluation.bestStrategy,
    worstStrategy: evaluation.worstStrategy,
    highestScore: evaluation.summary.highestScore,
    completedAt: evaluation.completedAt
  }));

  addAuditLog({
    type: 'evaluation',
    symbol: 'ENGINE',
    event: 'Evaluation list read',
    details: `Returned ${evaluations.length} stored simulation evaluation summaries.`,
    status: 'info'
  });

  response.json({ success: true, data: evaluations });
});

evaluationRoutes.get('/evaluations/:evaluationId', (request, response) => {
  const evaluation = requireEvaluation(request.params.evaluationId);

  addAuditLog({
    type: 'evaluation',
    symbol: evaluation.symbol,
    event: 'Evaluation details read',
    details: `Returned evaluation ${evaluation.evaluationId}.`,
    status: 'info'
  });

  response.json({ success: true, data: evaluation });
});

evaluationRoutes.delete('/evaluations/:evaluationId', (request, response) => {
  const evaluation = requireEvaluation(request.params.evaluationId);
  const deleted = deleteEvaluationResult(evaluation.evaluationId);

  addAuditLog({
    type: 'evaluation',
    symbol: evaluation.symbol,
    event: 'Evaluation deleted',
    details: `Deleted evaluation ${evaluation.evaluationId} and its local tuning notes.`,
    status: deleted ? 'success' : 'warning'
  });

  response.json({ success: true, data: { evaluationId: evaluation.evaluationId, deleted } });
});

evaluationRoutes.get('/evaluations/:evaluationId/export/json', (request, response) => {
  const evaluation = requireEvaluation(request.params.evaluationId);
  const report = buildEvaluationReport(evaluation, getTuningNotes(evaluation.evaluationId));

  addAuditLog({
    type: 'evaluation',
    symbol: evaluation.symbol,
    event: 'Evaluation JSON exported',
    details: `Exported JSON report for evaluation ${evaluation.evaluationId}.`,
    status: 'success'
  });

  response.setHeader('Content-Type', 'application/json');
  response.setHeader(
    'Content-Disposition',
    `attachment; filename="${evaluation.evaluationId}-report.json"`
  );
  response.json(report);
});

evaluationRoutes.get('/evaluations/:evaluationId/export/csv', (request, response) => {
  const evaluation = requireEvaluation(request.params.evaluationId);
  const csv = buildEvaluationCsv(evaluation, getTuningNotes(evaluation.evaluationId));

  addAuditLog({
    type: 'evaluation',
    symbol: evaluation.symbol,
    event: 'Evaluation CSV exported',
    details: `Exported CSV report for evaluation ${evaluation.evaluationId}.`,
    status: 'success'
  });

  response.setHeader('Content-Type', 'text/csv; charset=utf-8');
  response.setHeader(
    'Content-Disposition',
    `attachment; filename="${evaluation.evaluationId}-ranking.csv"`
  );
  response.send(csv);
});

evaluationRoutes.post('/evaluations/:evaluationId/tuning-notes', (request, response) => {
  const evaluation = requireEvaluation(request.params.evaluationId);
  const { strategyId, note } = request.body ?? {};

  if (typeof strategyId !== 'string' || !evaluation.strategyIds.includes(strategyId)) {
    throw new HttpError(400, 'strategyId must belong to this evaluation.');
  }

  if (typeof note !== 'string' || !note.trim()) {
    throw new HttpError(400, 'note is required.');
  }

  const tuningNote = createTuningNote({
    evaluationId: evaluation.evaluationId,
    strategyId,
    note: note.trim()
  });

  addAuditLog({
    type: 'evaluation',
    symbol: evaluation.symbol,
    event: 'Tuning note created',
    details: `Created local tuning note ${tuningNote.id} for ${strategyId} on evaluation ${evaluation.evaluationId}.`,
    status: 'success'
  });

  response.status(201).json({ success: true, data: tuningNote });
});

evaluationRoutes.get('/evaluations/:evaluationId/tuning-notes', (request, response) => {
  const evaluation = requireEvaluation(request.params.evaluationId);
  const notes = getTuningNotes(evaluation.evaluationId);

  addAuditLog({
    type: 'evaluation',
    symbol: evaluation.symbol,
    event: 'Tuning notes read',
    details: `Returned ${notes.length} local tuning notes for evaluation ${evaluation.evaluationId}.`,
    status: 'info'
  });

  response.json({ success: true, data: notes });
});
