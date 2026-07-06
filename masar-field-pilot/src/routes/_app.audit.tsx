import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage } from "@/components/module-page";
import { auditApi } from "@/lib/api";

export const Route = createFileRoute("/_app/audit")({
  component: AuditPage,
});

function AuditPage() {
  return (
    <ResourcePage
      title="Audit Logs"
      description="Read-only activity and audit log viewer."
      load={auditApi.logs}
      filters={[
        { name: 'page', label: 'Page', type: 'number' },
        { name: 'limit', label: 'Limit', type: 'number' },
        { name: 'keyword', label: 'Keyword' },
        { name: 'sort', label: 'Sort' },
        { name: 'fields', label: 'Fields' },
        { name: 'logType', label: 'Log type', type: 'select', options: ['all', 'audit', 'activity'] },
        { name: 'userId', label: 'User ID', type: 'number' },
        { name: 'entityType', label: 'Entity type' },
        { name: 'entityId', label: 'Entity ID', type: 'number' },
        { name: 'module', label: 'Module' },
        { name: 'targetType', label: 'Target type' },
        { name: 'targetId', label: 'Target ID', type: 'number' },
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
