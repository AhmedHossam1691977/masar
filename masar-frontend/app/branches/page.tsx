'use client';

import { ResourcePage } from '@/components/module-page';
import { branchesApi } from '@/lib/api';

export default function BranchesPage() {
  return (
    <ResourcePage
      title="Branches"
      description="Manage company branches, supervisors, and current members."
      load={branchesApi.list}
      create={branchesApi.create}
      update={branchesApi.update}
      detailBasePath="/branches"
      filters={[
        { name: 'keyword', label: 'Keyword' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'] },
      ]}
      formFields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'code', label: 'Code' },
        { name: 'address', label: 'Address' },
        { name: 'phone', label: 'Phone' },
        { name: 'email', label: 'Email' },
        { name: 'organizationId', label: 'Organization ID', type: 'number' },
        { name: 'supervisorId', label: 'Primary supervisor ID', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'] },
      ]}
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'code', label: 'Code' },
        { key: 'address', label: 'Address' },
        { key: 'status', label: 'Status' },
        { key: 'primarySupervisor.name', label: 'Primary supervisor' },
      ]}
    />
  );
}
