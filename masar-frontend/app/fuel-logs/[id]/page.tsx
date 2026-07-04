'use client';

import { useParams } from 'next/navigation';
import { ResourceDetailPage } from '@/components/module-page';
import { fuelApi } from '@/lib/api';

export default function FuelLogDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <ResourceDetailPage
      title={`Fuel Log #${id}`}
      load={() => fuelApi.get(id)}
      fields={[
        { key: 'id', label: 'ID' },
        { key: 'vehicle.plateNumber', label: 'Vehicle' },
        { key: 'user.name', label: 'User' },
        { key: 'liters', label: 'Liters' },
        { key: 'pricePerLiter', label: 'Price/liter' },
        { key: 'totalCost', label: 'Total' },
        { key: 'approvalStatus', label: 'Status' },
        { key: 'approver.name', label: 'Approver' },
        { key: 'rejectionReason', label: 'Rejection reason' },
      ]}
    />
  );
}
