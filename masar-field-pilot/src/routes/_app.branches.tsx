import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage } from "@/components/module-page";
import { branchesApi } from "@/lib/api";

export const Route = createFileRoute("/_app/branches")({
  component: BranchesPage,
});

function BranchesPage() {
  return (
    <ResourcePage
      title="Branches"
      description="Manage company branches, supervisors, and current members."
      load={branchesApi.list}
      create={branchesApi.create}
      update={branchesApi.update}
      detailBasePath="/branches"
      filters={[
        { name: 'page', label: 'Page', type: 'number' },
        { name: 'limit', label: 'Limit', type: 'number' },
        { name: 'keyword', label: 'Keyword' },
        { name: 'sort', label: 'Sort' },
        { name: 'fields', label: 'Fields' },
        { name: 'organizationId', label: 'Organization ID', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'] },
        { name: 'isActive', label: 'Active only', type: 'checkbox' },
      ]}
      formFields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'code', label: 'Code' },
        { name: 'address', label: 'Address' },
        { name: 'phone', label: 'Phone' },
        { name: 'email', label: 'Email' },
        { name: 'managerName', label: 'Manager name' },
        { name: 'notes', label: 'Notes', type: 'textarea' },
        { name: 'latitude', label: 'Latitude', type: 'number' },
        { name: 'longitude', label: 'Longitude', type: 'number' },
        { name: 'organizationId', label: 'Organization ID', type: 'number' },
        { name: 'supervisorId', label: 'Primary supervisor ID', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive'] },
        { name: 'isActive', label: 'Active', type: 'checkbox' },
      ]}
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'code', label: 'Code' },
        { key: 'address', label: 'Address' },
        { key: 'status', label: 'Status' },
        { key: 'managerName', label: 'Manager' },
        { key: 'primarySupervisor.name', label: 'Primary supervisor' },
      ]}
    />
  );
}
