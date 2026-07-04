'use client';

import { useParams } from 'next/navigation';
import { ResourceDetailPage } from '@/components/module-page';
import { supervisorDelegatesApi } from '@/lib/api';

export default function SupervisorDelegateDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <ResourceDetailPage
      title={`Supervisor Delegate #${id}`}
      load={() => supervisorDelegatesApi.get(id)}
      fields={[
        { key: 'id', label: 'ID' },
        { key: 'supervisor.name', label: 'Supervisor' },
        { key: 'delegate.name', label: 'Delegate' },
        { key: 'isActive', label: 'Active' },
        { key: 'createdAt', label: 'Created' },
      ]}
    />
  );
}
