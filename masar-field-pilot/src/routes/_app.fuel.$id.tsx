import { createFileRoute } from "@tanstack/react-router";
import { ResourceDetailPage } from "@/components/module-page";
import { fuelApi } from "@/lib/api";

export const Route = createFileRoute("/_app/fuel/$id")({
  component: FuelLogDetailPage,
});

function FuelLogDetailPage() {
  const { id } = Route.useParams();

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
