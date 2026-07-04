'use client';

import { ResourcePage } from '@/components/module-page';
import { tasksApi } from '@/lib/api';

export default function TasksPage() {
  return (
    <ResourcePage
      title="Tasks"
      description="Create, filter, edit, cancel, reassign, and update task status."
      load={tasksApi.list}
      create={tasksApi.create}
      update={tasksApi.update}
      detailBasePath="/tasks"
      filters={[
        { name: 'status', label: 'Status', type: 'select', options: ['pending', 'in_progress', 'done', 'completed', 'cancelled'] },
        { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high', 'urgent'] },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'assignedToId', label: 'Assigned to ID', type: 'number' },
      ]}
      formFields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'assignedToId', label: 'Assigned to ID', type: 'number', required: true },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high', 'urgent'] },
        { name: 'dueDate', label: 'Due date', type: 'datetime-local' },
        { name: 'locationAddress', label: 'Location address' },
        { name: 'latitude', label: 'Latitude', type: 'number' },
        { name: 'longitude', label: 'Longitude', type: 'number' },
      ]}
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'title', label: 'Title' },
        { key: 'assignedTo.name', label: 'Assigned to' },
        { key: 'branch.name', label: 'Branch' },
        { key: 'status', label: 'Status' },
        { key: 'priority', label: 'Priority' },
        { key: 'dueDate', label: 'Due date' },
      ]}
      actions={[
        {
          label: 'Reassign',
          run: async (record) => {
            const assignedToId = prompt('New assigned user ID');
            if (!assignedToId) return;
            await tasksApi.reassign(record.id, Number(assignedToId));
          },
        },
        {
          label: 'Status',
          run: async (record) => {
            const status = prompt('New status: pending, in_progress, done, completed, cancelled', record.status || 'in_progress');
            if (!status) return;
            await tasksApi.updateStatus(record.id, status);
          },
        },
        { label: 'Cancel', run: (record) => tasksApi.cancel(record.id), confirm: 'Cancel this task?' },
      ]}
    />
  );
}
