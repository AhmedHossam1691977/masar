'use client';

import { ResourcePage } from '@/components/module-page';
import { usersApi } from '@/lib/api';

export default function UsersPage() {
  return (
    <ResourcePage
      title="Users"
      description="Manage application users, roles, branches, and account state."
      load={usersApi.list}
      create={usersApi.create}
      update={usersApi.update}
      detailBasePath="/users"
      actions={[
        {
          label: 'Soft delete',
          confirm: 'Soft delete this user?',
          run: (record) => usersApi.softDelete(record.id),
        },
        {
          label: 'Hard delete',
          confirm: 'Permanently delete this user?',
          run: (record) => usersApi.hardDelete(record.id),
        },
      ]}
      filters={[
        { name: 'keyword', label: 'Keyword' },
        { name: 'roleId', label: 'Role ID', type: 'number' },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'suspended'] },
      ]}
      formFields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'email', label: 'Email' },
        { name: 'phone', label: 'Phone' },
        { name: 'password', label: 'Password' },
        { name: 'roleId', label: 'Role ID', type: 'number' },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'nationalId', label: 'National ID' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'suspended'] },
        { name: 'isActive', label: 'Active', type: 'checkbox' },
        { name: 'isBlocked', label: 'Blocked', type: 'checkbox' },
      ]}
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'roleDetails.name', label: 'Role' },
        { key: 'directBranch.name', label: 'Branch' },
        { key: 'status', label: 'Status' },
      ]}
    />
  );
}
