'use client';

import { ResourcePage } from '@/components/module-page';
import { auditApi } from '@/lib/api';

export default function AuditPage() {
  return (
    <ResourcePage
      title="Audit Logs"
      description="Read-only activity and audit log viewer."
      load={auditApi.logs}
      filters={[
        { name: 'logType', label: 'Log type', type: 'select', options: ['all', 'audit', 'activity'] },
        { name: 'userId', label: 'User ID', type: 'number' },
        { name: 'entityType', label: 'Entity type' },
        { name: 'module', label: 'Module' },
        { name: 'dateFrom', label: 'Date from', type: 'date' },
        { name: 'dateTo', label: 'Date to', type: 'date' },
      ]}
      columns={[
        { key: 'createdAt', label: 'Time' },
        { key: 'action', label: 'Action' },
        { key: 'module', label: 'Module' },
        { key: 'entityType', label: 'Entity' },
        { key: 'targetType', label: 'Target type' },
        { key: 'targetId', label: 'Target ID' },
        { key: 'ipAddress', label: 'IP' },
      ]}
    />
  );
}
