import { runEvaluation } from '../evaluation/evaluationRunner.js';
import { storeEvaluation } from '../evaluation/evaluationStore.js';
import type { StudyDayRecord, StudySummary } from '../types/engine.js';
import { HttpError } from '../utils/httpError.js';
import {
  buildStudySummary,
  requireStudy,
  requireStudyDay,
  updateStudyDay
} from './studyStore.js';

function buildRiskIncidents(input: {
  maxDrawdown: number;
  highestScore: number;
  totalSignals: number;
}) {
  const incidents: string[] = [];

  if (input.maxDrawdown < -10) {
    incidents.push('Max drawdown worse than -10%.');
  }
  if (input.highestScore < 50) {
    incidents.push('Highest score below 50.');
  }
  if (input.totalSignals === 0) {
    incidents.push('No simulated signals generated.');
  }

  return incidents;
}

export function runStudyDay(input: {
  studyId: string;
  dayNumber: number;
  notes?: string;
}): { day: StudyDayRecord; summary: StudySummary } {
  const study = requireStudy(input.studyId);
  const day = requireStudyDay(input.studyId, input.dayNumber);

  if (study.status !== 'ACTIVE') {
    throw new HttpError(400, 'Study day runs are allowed only while the study is ACTIVE.');
  }

  if (day.status === 'COMPLETED') {
    throw new HttpError(400, 'Study day is already completed.');
  }

  const evaluation = storeEvaluation(
    runEvaluation({
      symbol: study.symbol,
      timeframe: study.timeframe,
      period: study.period,
      datasetId: study.datasetId,
      strategyIds: study.strategyIds,
      notes: input.notes
    })
  );
  const topMetric = evaluation.results[0]?.ranking[0];
  const highestScore = evaluation.summary.highestScore;
  const winRate = topMetric?.winRate ?? 0;
  const profitFactor = topMetric?.profitFactor ?? 0;
  const maxDrawdown = topMetric?.maxDrawdown ?? 0;
  const totalSignals = evaluation.summary.totalSignals;

  const updatedDay = updateStudyDay(input.studyId, input.dayNumber, {
    status: 'COMPLETED',
    evaluationId: evaluation.evaluationId,
    bestStrategy: evaluation.bestStrategy,
    worstStrategy: evaluation.worstStrategy,
    highestScore,
    winRate,
    profitFactor,
    maxDrawdown,
    totalSignals,
    riskIncidents: buildRiskIncidents({ maxDrawdown, highestScore, totalSignals }),
    notes: input.notes?.trim() || day.notes,
    completedAt: evaluation.completedAt
  });

  return {
    day: updatedDay,
    summary: buildStudySummary(input.studyId)
  };
}

export function skipStudyDay(input: {
  studyId: string;
  dayNumber: number;
  notes?: string;
}): { day: StudyDayRecord; summary: StudySummary } {
  const study = requireStudy(input.studyId);
  const day = requireStudyDay(input.studyId, input.dayNumber);

  if (study.status !== 'ACTIVE' && study.status !== 'PAUSED') {
    throw new HttpError(400, 'Only active or paused studies can skip days.');
  }
  if (day.status === 'COMPLETED') {
    throw new HttpError(400, 'Completed study days cannot be skipped.');
  }

  const updatedDay = updateStudyDay(input.studyId, input.dayNumber, {
    status: 'SKIPPED',
    notes: input.notes?.trim() || day.notes,
    completedAt: new Date().toISOString()
  });

  return {
    day: updatedDay,
    summary: buildStudySummary(input.studyId)
  };
}
