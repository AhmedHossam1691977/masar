import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage } from "@/components/module-page";
import { ordersApi } from "@/lib/api";
import { orderRefreshEventName } from "@/hooks/use-order-notifications";

export const Route = createFileRoute("/_app/orders")({
  component: OrdersPage,
});

const formatDuration = (seconds?: number | null) => {
  if (!seconds) return "-";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) return `${hours}h ${remainingMinutes}m`;
  if (minutes > 0) return `${minutes}m ${remainingSeconds}s`;
  return `${remainingSeconds}s`;
};

function OrdersPage() {
  return (
    <ResourcePage
      title="Orders"
      description="Keeta delivery orders, delegate assignment, delivery state, and elapsed time."
      load={ordersApi.list}
      detailBasePath="/orders"
      refreshEvents={[orderRefreshEventName]}
      filters={[
        { name: "page", label: "Page", type: "number" },
        { name: "limit", label: "Limit", type: "number" },
        { name: "keyword", label: "Keyword" },
        { name: "sort", label: "Sort" },
        { name: "status", label: "Status", type: "select", options: ["pending", "accepted", "in_progress", "delivered", "cancelled"] },
        { name: "delegateId", label: "Delegate ID", type: "number" },
        { name: "dateFrom", label: "Date from", type: "date" },
        { name: "dateTo", label: "Date to", type: "date" },
      ]}
      columns={[
        { key: "id", label: "ID" },
        { key: "keetaOrderId", label: "Keeta order" },
        { key: "delegate.name", label: "Delegate" },
        { key: "status", label: "Status" },
        { key: "pickupAddress", label: "Pickup" },
        { key: "dropoffAddress", label: "Dropoff" },
        { key: "assignedAt", label: "Assigned at" },
        { key: "totalDurationSeconds", label: "Elapsed", render: (record) => formatDuration(record.totalDurationSeconds) },
      ]}
    />
  );
}
