import type { AuditLog } from '../types/engine.js';

type AuditInput = Omit<AuditLog, 'id' | 'timestamp'>;

const auditLogs: AuditLog[] = [];

export function addAuditLog(input: AuditInput) {
  const log: AuditLog = {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...input
  };

  auditLogs.unshift(log);
  return log;
}

export function getAuditLogs() {
  return auditLogs;
}
