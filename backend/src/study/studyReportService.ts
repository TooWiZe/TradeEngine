import type { StudyReport } from '../types/engine.js';
import { buildStudySummary, getStudyDays, requireStudy, STUDY_WARNING } from './studyStore.js';

function csvEscape(value: string | number | string[] | undefined) {
  const text = Array.isArray(value) ? value.join('; ') : value === undefined ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function buildRecommendation(assessment: StudyReport['summary']['readinessAssessment']) {
  if (assessment === 'PROMISING_FOR_REVIEW') {
    return 'Results are promising for review in continued simulation. This is not approval for real trading.';
  }

  if (assessment === 'NOT_READY') {
    return 'The engine is not ready based on the completed simulation study metrics. Continue local testing and tuning.';
  }

  return 'More completed simulation days are required before the study can be reviewed.';
}

export function buildStudyReport(studyId: string): StudyReport {
  const study = requireStudy(studyId);
  const days = getStudyDays(studyId);
  const summary = buildStudySummary(studyId);

  return {
    study,
    days,
    summary,
    recommendation: buildRecommendation(summary.readinessAssessment),
    simulationOnly: true,
    disclaimer: STUDY_WARNING,
    exportedAt: new Date().toISOString()
  };
}

export function buildStudyCsv(studyId: string) {
  const days = getStudyDays(studyId);
  const headers = [
    'dayNumber',
    'date',
    'status',
    'evaluationId',
    'bestStrategy',
    'worstStrategy',
    'highestScore',
    'winRate',
    'profitFactor',
    'maxDrawdown',
    'totalSignals',
    'riskIncidents',
    'notes'
  ];

  return [
    headers.map(csvEscape).join(','),
    ...days.map((day) =>
      [
        day.dayNumber,
        day.date,
        day.status,
        day.evaluationId,
        day.bestStrategy,
        day.worstStrategy,
        day.highestScore,
        day.winRate,
        day.profitFactor,
        day.maxDrawdown,
        day.totalSignals,
        day.riskIncidents,
        day.notes
      ]
        .map(csvEscape)
        .join(',')
    )
  ].join('\n');
}
