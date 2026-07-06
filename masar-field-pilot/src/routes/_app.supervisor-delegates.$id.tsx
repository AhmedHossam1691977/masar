import { createFileRoute } from "@tanstack/react-router";
import { ResourceDetailPage } from "@/components/module-page";
import { supervisorDelegatesApi } from "@/lib/api";

export const Route = createFileRoute("/_app/supervisor-delegates/$id")({
  component: SupervisorDelegateDetailPage,
});

function SupervisorDelegateDetailPage() {
  const { id } = Route.useParams();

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
