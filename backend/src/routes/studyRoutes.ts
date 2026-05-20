import { Router } from 'express';
import { addAuditLog } from '../audit/auditLogger.js';
import type { StudyRunRequest } from '../types/engine.js';
import { HttpError } from '../utils/httpError.js';
import { buildStudyCsv, buildStudyReport } from '../study/studyReportService.js';
import { runStudyDay, skipStudyDay } from '../study/studyRunner.js';
import {
  buildStudySummary,
  createStudy,
  deleteStudy,
  getStudyDays,
  listStudies,
  requireStudy,
  updateStudyDayNotes,
  updateStudyNotes,
  updateStudyStatus
} from '../study/studyStore.js';

export const studyRoutes = Router();

function parseDayNumber(input: unknown) {
  const dayNumber = Number(input);
  if (!Number.isInteger(dayNumber) || dayNumber < 1) {
    throw new HttpError(400, 'dayNumber must be a positive integer.');
  }

  return dayNumber;
}

function readNotes(input: unknown) {
  if (input === undefined || input === null) return undefined;
  if (typeof input !== 'string') {
    throw new HttpError(400, 'notes must be a string.');
  }

  return input;
}

studyRoutes.post('/studies', (request, response) => {
  const input = (request.body ?? {}) as StudyRunRequest;
  const created = createStudy({
    ...input,
    durationDays: input.durationDays ?? 30
  });

  addAuditLog({
    type: 'study',
    symbol: created.study.symbol,
    event: 'Study created',
    details: `Created ${created.study.durationDays}-day simulation-only study ${created.study.studyId} using ${created.study.datasetId ?? 'mock candles'}.`,
    status: 'success'
  });

  response.status(201).json({ success: true, data: created });
});

studyRoutes.get('/studies', (_request, response) => {
  const studies = listStudies();

  addAuditLog({
    type: 'study',
    symbol: 'ENGINE',
    event: 'Study list read',
    details: `Returned ${studies.length} local study records.`,
    status: 'info'
  });

  response.json({ success: true, data: studies });
});

studyRoutes.get('/studies/:studyId', (request, response) => {
  const study = requireStudy(request.params.studyId);

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study detail read',
    details: `Returned study ${study.studyId} with daily records and summary.`,
    status: 'info'
  });

  response.json({
    success: true,
    data: {
      study,
      days: getStudyDays(study.studyId),
      summary: buildStudySummary(study.studyId)
    }
  });
});

studyRoutes.post('/studies/:studyId/run-day', (request, response) => {
  const study = requireStudy(request.params.studyId);
  const dayNumber = parseDayNumber(request.body?.dayNumber);
  const notes = readNotes(request.body?.notes);

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study day run started',
    details: `Started simulation-only day ${dayNumber} run for study ${study.studyId}.`,
    status: 'info'
  });

  try {
    const result = runStudyDay({ studyId: study.studyId, dayNumber, notes });

    addAuditLog({
      type: 'study',
      symbol: study.symbol,
      event: 'Study day run completed',
      details: `Completed day ${dayNumber} for study ${study.studyId}. Evaluation ${result.day.evaluationId}. No real trades were placed.`,
      status: 'success'
    });

    response.json({ success: true, data: result });
  } catch (error) {
    addAuditLog({
      type: 'study',
      symbol: study.symbol,
      event: 'Study day run failed',
      details: error instanceof Error ? error.message : 'Study day run failed.',
      status: 'error'
    });

    throw error;
  }
});

studyRoutes.post('/studies/:studyId/skip-day', (request, response) => {
  const study = requireStudy(request.params.studyId);
  const dayNumber = parseDayNumber(request.body?.dayNumber);
  const result = skipStudyDay({
    studyId: study.studyId,
    dayNumber,
    notes: readNotes(request.body?.notes)
  });

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study day skipped',
    details: `Skipped day ${dayNumber} for study ${study.studyId}.`,
    status: 'warning'
  });

  response.json({ success: true, data: result });
});

studyRoutes.put('/studies/:studyId/notes', (request, response) => {
  const study = updateStudyNotes(request.params.studyId, readNotes(request.body?.notes) ?? '');

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study notes updated',
    details: `Updated notes for study ${study.studyId}.`,
    status: 'success'
  });

  response.json({ success: true, data: study });
});

studyRoutes.put('/studies/:studyId/day/:dayNumber/notes', (request, response) => {
  const study = requireStudy(request.params.studyId);
  const dayNumber = parseDayNumber(request.params.dayNumber);
  const day = updateStudyDayNotes(study.studyId, dayNumber, readNotes(request.body?.notes) ?? '');

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study day notes updated',
    details: `Updated notes for study ${study.studyId} day ${dayNumber}.`,
    status: 'success'
  });

  response.json({ success: true, data: day });
});

studyRoutes.post('/studies/:studyId/pause', (request, response) => {
  const study = updateStudyStatus(request.params.studyId, 'PAUSED');

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study paused',
    details: `Paused study ${study.studyId}.`,
    status: 'success'
  });

  response.json({ success: true, data: study });
});

studyRoutes.post('/studies/:studyId/resume', (request, response) => {
  const study = updateStudyStatus(request.params.studyId, 'ACTIVE');

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study resumed',
    details: `Resumed study ${study.studyId}.`,
    status: 'success'
  });

  response.json({ success: true, data: study });
});

studyRoutes.post('/studies/:studyId/complete', (request, response) => {
  const study = updateStudyStatus(request.params.studyId, 'COMPLETED');

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study completed',
    details: `Completed study ${study.studyId}.`,
    status: 'success'
  });

  response.json({ success: true, data: study });
});

studyRoutes.delete('/studies/:studyId', (request, response) => {
  const study = requireStudy(request.params.studyId);
  const deleted = deleteStudy(study.studyId);

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study deleted',
    details: `Deleted local study ${study.studyId} and its daily records.`,
    status: deleted ? 'success' : 'warning'
  });

  response.json({ success: true, data: { studyId: study.studyId, deleted } });
});

studyRoutes.get('/studies/:studyId/export/json', (request, response) => {
  const study = requireStudy(request.params.studyId);
  const report = buildStudyReport(study.studyId);

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study JSON exported',
    details: `Exported JSON report for study ${study.studyId}.`,
    status: 'success'
  });

  response.setHeader('Content-Type', 'application/json');
  response.setHeader('Content-Disposition', `attachment; filename="${study.studyId}-report.json"`);
  response.json(report);
});

studyRoutes.get('/studies/:studyId/export/csv', (request, response) => {
  const study = requireStudy(request.params.studyId);
  const csv = buildStudyCsv(study.studyId);

  addAuditLog({
    type: 'study',
    symbol: study.symbol,
    event: 'Study CSV exported',
    details: `Exported CSV report for study ${study.studyId}.`,
    status: 'success'
  });

  response.setHeader('Content-Type', 'text/csv; charset=utf-8');
  response.setHeader('Content-Disposition', `attachment; filename="${study.studyId}-days.csv"`);
  response.send(csv);
});
