'use client';

import { ResourcePage } from '@/components/module-page';
import { vehiclesApi } from '@/lib/api';

export default function VehiclesPage() {
  return (
    <ResourcePage
      title="Vehicles"
      description="Manage fleet vehicles, status, and custody history."
      load={vehiclesApi.list}
      create={vehiclesApi.create}
      update={vehiclesApi.update}
      remove={vehiclesApi.delete}
      detailBasePath="/vehicles"
      filters={[
        { name: 'keyword', label: 'Keyword' },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'year', label: 'Year', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'in_use', 'maintenance', 'inactive', 'out_of_service'] },
      ]}
      formFields={[
        { name: 'plateNumber', label: 'Plate number', required: true },
        { name: 'brand', label: 'Brand' },
        { name: 'model', label: 'Model' },
        { name: 'year', label: 'Year', type: 'number' },
        { name: 'color', label: 'Color' },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'in_use', 'maintenance', 'inactive', 'out_of_service'] },
        { name: 'currentOdometer', label: 'Current odometer', type: 'number' },
        { name: 'notes', label: 'Notes', type: 'textarea' },
      ]}
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'plateNumber', label: 'Plate' },
        { key: 'brand', label: 'Brand' },
        { key: 'model', label: 'Model' },
        { key: 'branch.name', label: 'Branch' },
        { key: 'status', label: 'Status' },
        { key: 'currentOdometer', label: 'Odometer' },
      ]}
    />
  );
}
