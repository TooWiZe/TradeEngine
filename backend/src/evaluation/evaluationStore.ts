import type { EvaluationRunResult, StrategyTuningNote } from '../types/engine.js';

const evaluations = new Map<string, EvaluationRunResult>();
const tuningNotes = new Map<string, StrategyTuningNote[]>();

export function storeEvaluation(result: EvaluationRunResult) {
  evaluations.set(result.evaluationId, result);
  return result;
}

export function listEvaluationResults() {
  return Array.from(evaluations.values()).sort((left, right) =>
    right.completedAt.localeCompare(left.completedAt)
  );
}

export function getEvaluationResult(evaluationId: string) {
  return evaluations.get(evaluationId);
}

export function deleteEvaluationResult(evaluationId: string) {
  tuningNotes.delete(evaluationId);
  return evaluations.delete(evaluationId);
}

export function createTuningNote(input: {
  evaluationId: string;
  strategyId: string;
  note: string;
}): StrategyTuningNote {
  const tuningNote: StrategyTuningNote = {
    id: `NOTE-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    evaluationId: input.evaluationId,
    strategyId: input.strategyId,
    note: input.note,
    createdAt: new Date().toISOString(),
    createdBy: 'LOCAL_USER'
  };

  const currentNotes = tuningNotes.get(input.evaluationId) ?? [];
  tuningNotes.set(input.evaluationId, [tuningNote, ...currentNotes]);
  return tuningNote;
}

export function getTuningNotes(evaluationId: string) {
  return tuningNotes.get(evaluationId) ?? [];
}
