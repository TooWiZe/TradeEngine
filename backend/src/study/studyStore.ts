import { isStrategyVersion, listStrategies } from '../strategies/strategyRegistry.js';
import type {
  StudyDayRecord,
  StudyRecord,
  StudyRunRequest,
  StudyStatus,
  StudySummary
} from '../types/engine.js';
import { HttpError } from '../utils/httpError.js';

export const STUDY_WARNING =
  'Study Mode is for simulation-only engine evaluation. It does not provide financial advice, does not place trades, does not connect to an exchange, and does not manage real funds.';

const studies = new Map<string, StudyRecord>();
const studyDays = new Map<string, StudyDayRecord[]>();

function createStudyId() {
  return `STUDY-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function clampDuration(input: unknown) {
  const parsed = Number(input ?? 30);
  const duration = Number.isFinite(parsed) ? Math.trunc(parsed) : 30;

  if (duration < 7) {
    throw new HttpError(400, 'durationDays must be at least 7.');
  }
  if (duration > 90) {
    throw new HttpError(400, 'durationDays must be no more than 90.');
  }

  return duration;
}

function addDays(startedAt: string, dayOffset: number) {
  const date = new Date(startedAt);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date.toISOString();
}

function mostFrequent(values: Array<string | undefined>) {
  const counts = values.reduce<Record<string, number>>((accumulator, value) => {
    if (!value) return accumulator;
    accumulator[value] = (accumulator[value] ?? 0) + 1;
    return accumulator;
  }, {});

  return (
    Object.entries(counts).sort((left, right) => {
      if (right[1] !== left[1]) return right[1] - left[1];
      return left[0].localeCompare(right[0]);
    })[0]?.[0] ?? 'none'
  );
}

function roundMetric(value: number) {
  return Number(value.toFixed(2));
}

function computeReadiness(input: {
  completedDays: number;
  averageWinRate: number;
  averageProfitFactor: number;
  worstDrawdown: number;
}) {
  if (input.completedDays < 30) {
    return 'NEEDS_MORE_TESTING' as const;
  }

  if (
    input.averageProfitFactor < 1 ||
    input.averageWinRate < 50 ||
    input.worstDrawdown < -15
  ) {
    return 'NOT_READY' as const;
  }

  if (
    input.completedDays >= 30 &&
    input.averageProfitFactor >= 1.2 &&
    input.averageWinRate >= 55 &&
    input.worstDrawdown >= -10
  ) {
    return 'PROMISING_FOR_REVIEW' as const;
  }

  return 'NEEDS_MORE_TESTING' as const;
}

export function createStudy(input: StudyRunRequest) {
  const now = new Date().toISOString();
  const studyId = createStudyId();
  const durationDays = clampDuration(input.durationDays);
  const strategyIds =
    Array.isArray(input.strategyIds) && input.strategyIds.length > 0
      ? input.strategyIds
      : listStrategies().map((strategy) => strategy.strategyId);

  strategyIds.forEach((strategyId) => {
    if (!isStrategyVersion(strategyId)) {
      throw new HttpError(400, `Unknown strategyId: ${String(strategyId)}.`);
    }
  });

  const study: StudyRecord = {
    studyId,
    title: input.title?.trim() || `${input.symbol || 'BTC/PHP'} ${durationDays}-Day Engine Evaluation`,
    symbol: input.symbol?.trim() || 'BTC/PHP',
    timeframe: input.timeframe?.trim() || '15m',
    period: input.period?.trim() || '30D',
    datasetId: input.datasetId?.trim() || undefined,
    strategyIds,
    durationDays,
    status: 'ACTIVE',
    startedAt: now,
    notes: input.notes?.trim() || undefined,
    simulationOnly: true
  };

  const days = Array.from({ length: durationDays }, (_, index) => ({
    dayId: `${studyId}-DAY-${String(index + 1).padStart(2, '0')}`,
    studyId,
    dayNumber: index + 1,
    status: 'PENDING' as const,
    date: addDays(now, index),
    riskIncidents: []
  }));

  studies.set(studyId, study);
  studyDays.set(studyId, days);

  return { study, days };
}

export function listStudies() {
  return Array.from(studies.values()).sort((left, right) =>
    right.startedAt.localeCompare(left.startedAt)
  );
}

export function getStudy(studyId: string) {
  return studies.get(studyId);
}

export function requireStudy(studyId: string) {
  const study = getStudy(studyId);
  if (!study) {
    throw new HttpError(404, 'Study not found.');
  }

  return study;
}

export function getStudyDays(studyId: string) {
  return studyDays.get(studyId) ?? [];
}

export function requireStudyDay(studyId: string, dayNumber: number) {
  const day = getStudyDays(studyId).find((candidate) => candidate.dayNumber === dayNumber);
  if (!day) {
    throw new HttpError(404, 'Study day not found.');
  }

  return day;
}

export function updateStudy(studyId: string, updates: Partial<StudyRecord>) {
  const current = requireStudy(studyId);
  const next = { ...current, ...updates };
  studies.set(studyId, next);
  return next;
}

export function updateStudyStatus(studyId: string, status: StudyStatus) {
  return updateStudy(studyId, {
    status,
    completedAt: status === 'COMPLETED' ? new Date().toISOString() : undefined
  });
}

export function updateStudyNotes(studyId: string, notes: string) {
  return updateStudy(studyId, { notes: notes.trim() || undefined });
}

export function updateStudyDay(
  studyId: string,
  dayNumber: number,
  updates: Partial<StudyDayRecord>
) {
  const days = getStudyDays(studyId);
  const index = days.findIndex((candidate) => candidate.dayNumber === dayNumber);
  if (index < 0) {
    throw new HttpError(404, 'Study day not found.');
  }

  const updated = { ...days[index], ...updates };
  const nextDays = [...days];
  nextDays[index] = updated;
  studyDays.set(studyId, nextDays);

  const study = requireStudy(studyId);
  const terminalDayCount = nextDays.filter((day) => day.status !== 'PENDING').length;
  if (terminalDayCount === study.durationDays && study.status !== 'COMPLETED') {
    updateStudy(studyId, { status: 'COMPLETED', completedAt: new Date().toISOString() });
  }

  return updated;
}

export function updateStudyDayNotes(studyId: string, dayNumber: number, notes: string) {
  return updateStudyDay(studyId, dayNumber, { notes: notes.trim() || undefined });
}

export function deleteStudy(studyId: string) {
  studyDays.delete(studyId);
  return studies.delete(studyId);
}

export function buildStudySummary(studyId: string): StudySummary {
  const study = requireStudy(studyId);
  const days = getStudyDays(studyId);
  const completed = days.filter((day) => day.status === 'COMPLETED');
  const completedDays = completed.length;
  const skippedDays = days.filter((day) => day.status === 'SKIPPED').length;
  const averageWinRate =
    completedDays > 0
      ? roundMetric(completed.reduce((sum, day) => sum + (day.winRate ?? 0), 0) / completedDays)
      : 0;
  const averageProfitFactor =
    completedDays > 0
      ? roundMetric(
          completed.reduce((sum, day) => sum + (day.profitFactor ?? 0), 0) / completedDays
        )
      : 0;
  const worstDrawdown =
    completedDays > 0 ? Math.min(...completed.map((day) => day.maxDrawdown ?? 0)) : 0;
  const totalSignals = days.reduce((sum, day) => sum + (day.totalSignals ?? 0), 0);
  const riskIncidentCount = days.reduce((sum, day) => sum + day.riskIncidents.length, 0);
  const bestStrategyOverall = mostFrequent(completed.map((day) => day.bestStrategy));
  const mostConsistentStrategy = bestStrategyOverall;

  return {
    studyId: study.studyId,
    totalDays: study.durationDays,
    completedDays,
    skippedDays,
    averageWinRate,
    averageProfitFactor,
    worstDrawdown,
    bestStrategyOverall,
    mostConsistentStrategy,
    totalSignals,
    riskIncidentCount,
    readinessAssessment: computeReadiness({
      completedDays,
      averageWinRate,
      averageProfitFactor,
      worstDrawdown
    }),
    warning: STUDY_WARNING
  };
}
