import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage } from "@/components/module-page";
import { assetsApi } from "@/lib/api";

export const Route = createFileRoute("/_app/assets")({
  component: AssetsPage,
});

function AssetsPage() {
  return (
    <ResourcePage
      title="Assets"
      description="Manage branch assets, assignment state, and inventory status."
      load={assetsApi.list}
      create={assetsApi.create}
      update={assetsApi.update}
      remove={assetsApi.delete}
      detailBasePath="/assets"
      filters={[
        { name: 'page', label: 'Page', type: 'number' },
        { name: 'limit', label: 'Limit', type: 'number' },
        { name: 'keyword', label: 'Keyword' },
        { name: 'sort', label: 'Sort' },
        { name: 'fields', label: 'Fields' },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'type', label: 'Type' },
        { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'in_use', 'returned', 'maintenance', 'lost', 'damaged'] },
      ]}
      formFields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'type', label: 'Type' },
        { name: 'serialNumber', label: 'Serial number' },
        { name: 'branchId', label: 'Branch ID', type: 'number' },
        { name: 'value', label: 'Value', type: 'number' },
        { name: 'status', label: 'Status', type: 'select', options: ['available', 'assigned', 'in_use', 'returned', 'maintenance', 'lost', 'damaged'] },
        { name: 'notes', label: 'Notes', type: 'textarea' },
      ]}
      columns={[
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'type', label: 'Type' },
        { key: 'serialNumber', label: 'Serial' },
        { key: 'branch.name', label: 'Branch' },
        { key: 'status', label: 'Status' },
      ]}
    />
  );
}
