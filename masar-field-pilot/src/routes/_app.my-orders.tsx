import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { ResourcePage } from "@/components/module-page";
import { ordersApi, type Query } from "@/lib/api";
import { orderRefreshEventName } from "@/hooks/use-order-notifications";

export const Route = createFileRoute("/_app/my-orders")({
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const loadMine = useCallback((query?: Query) => ordersApi.mine(query), []);

  return (
    <ResourcePage
      title="My Orders"
      description="Orders assigned to the signed-in delegate."
      load={loadMine}
      detailBasePath="/orders"
      refreshEvents={[orderRefreshEventName]}
      filters={[
        { name: "page", label: "Page", type: "number" },
        { name: "limit", label: "Limit", type: "number" },
        { name: "status", label: "Status", type: "select", options: ["pending", "accepted", "in_progress", "delivered", "cancelled"] },
        { name: "dateFrom", label: "Date from", type: "date" },
        { name: "dateTo", label: "Date to", type: "date" },
      ]}
      columns={[
        { key: "keetaOrderId", label: "Keeta order" },
        { key: "status", label: "Status" },
        { key: "pickupAddress", label: "Pickup" },
        { key: "dropoffAddress", label: "Dropoff" },
        { key: "assignedAt", label: "Assigned at" },
      ]}
      actions={[
        { label: "Accepted", run: (record) => ordersApi.updateStatus(record.id, "accepted") },
        { label: "On the way", run: (record) => ordersApi.updateStatus(record.id, "in_progress") },
        { label: "Delivered", run: (record) => ordersApi.updateStatus(record.id, "delivered") },
      ]}
    />
  );
}
