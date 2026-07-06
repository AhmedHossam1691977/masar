import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ApiError, ordersApi } from "@/lib/api";
import { firstRecord, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { orderRefreshEventName } from "@/hooks/use-order-notifications";

export const Route = createFileRoute("/_app/orders/$id")({
  component: OrderDetailPage,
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

function CoordinateLink({ lat, lng, label }: { lat?: string | number; lng?: string | number; label: string }) {
  if (lat === undefined || lng === undefined || lat === null || lng === null) return <span>-</span>;
  return (
    <a
      className="font-medium text-blue-700 underline"
      href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`}
      target="_blank"
      rel="noreferrer"
    >
      {label}
    </a>
  );
}

function OrderDetailPage() {
  const { id } = Route.useParams();
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError("");
    try {
      setOrder(firstRecord(await ordersApi.get(id)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load order");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  useEffect(() => {
    const refreshOrder = (event: Event) => {
      const detail = (event as CustomEvent<{ data?: { orderId?: number | string } }>).detail;

      if (!detail?.data?.orderId || String(detail.data.orderId) === String(id)) {
        void load();
      }
    };

    window.addEventListener(orderRefreshEventName, refreshOrder);

    return () => {
      window.removeEventListener(orderRefreshEventName, refreshOrder);
    };
  }, [id]);

  const setStatus = async (status: string) => {
    setError("");
    setMessage("");
    try {
      await ordersApi.updateStatus(id, status);
      setMessage(`Order marked ${status}.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Status update failed");
    }
  };

  if (isLoading) return <p className="text-slate-600">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Order #{id}</h1>
        <Link to="/orders" className="text-sm text-slate-600 underline">
          Back to orders
        </Link>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-4">
        {[
          ["keetaOrderId", "Keeta order"],
          ["status", "Status"],
          ["delegate.name", "Delegate"],
          ["customerName", "Customer"],
          ["customerPhone", "Customer phone"],
          ["assignedAt", "Assigned at"],
          ["pickedUpAt", "Picked up at"],
          ["deliveredAt", "Delivered at"],
        ].map(([key, label]) => (
          <div key={key}>
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{valueAt(order, key)}</p>
          </div>
        ))}
        <div>
          <p className="text-xs uppercase text-slate-500">Total elapsed</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{formatDuration(order?.totalDurationSeconds)}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">Delivery elapsed</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{formatDuration(order?.activeDeliverySeconds)}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-950">Route</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Point A</p>
              <p className="mt-2 text-sm font-medium text-slate-900">{order?.pickupAddress || "-"}</p>
              <p className="mt-2 text-xs text-slate-500">
                <CoordinateLink lat={order?.pickupLat} lng={order?.pickupLng} label="Open pickup map" />
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Point B</p>
              <p className="mt-2 text-sm font-medium text-slate-900">{order?.dropoffAddress || "-"}</p>
              <p className="mt-2 text-xs text-slate-500">
                <CoordinateLink lat={order?.dropoffLat} lng={order?.dropoffLng} label="Open dropoff map" />
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-slate-950">Delegate actions</h2>
          <div className="mt-4 grid gap-2">
            <Button type="button" variant="outline" onClick={() => setStatus("accepted")}>
              Accepted
            </Button>
            <Button type="button" variant="outline" onClick={() => setStatus("in_progress")}>
              On the way
            </Button>
            <Button type="button" onClick={() => setStatus("delivered")}>
              Delivered
            </Button>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Timeline</h2>
        <div className="divide-y divide-slate-100">
          {(order?.statusLogs || []).length === 0 && <p className="px-4 py-6 text-sm text-slate-500">No status logs found.</p>}
          {(order?.statusLogs || []).map((row: any) => (
            <div key={row.id} className="grid gap-1 px-4 py-3 text-sm md:grid-cols-[160px_160px_190px_1fr]">
              <p className="font-medium text-slate-900">{row.status}</p>
              <p className="text-slate-600">{valueAt(row, "user.name")}</p>
              <p className="text-slate-600">{valueAt(row, "createdAt")}</p>
              <p className="text-slate-600">{row.note || "-"}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
