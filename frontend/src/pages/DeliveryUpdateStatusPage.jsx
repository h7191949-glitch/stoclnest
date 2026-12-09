import { useMemo, useState } from "react";
import DeliveryTable from "../components/delivery/DeliveryTable";
import useDeliveries from "../components/delivery/useDeliveries";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./DeliveryUpdateStatusPage.css";

function DeliveryUpdateStatusPage() {
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const { deliveries, loading, error, refresh } = useDeliveries();
  const updatable = useMemo(() => deliveries.filter((delivery) => delivery.status !== "DELIVERED"), [deliveries]);
  const visibleDeliveries = statusFilter === "ALL"
    ? deliveries
    : statusFilter === "ACTIVE"
      ? updatable
      : deliveries.filter((delivery) => delivery.status === statusFilter);

  if (loading) return <p className="route-page-state" role="status">Loading delivery statuses…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="delivery-update-status-page">
      <div className="route-panel">
        <label className="delivery-status-filter">
          Show
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ACTIVE">Deliveries needing an update</option>
            <option value="ALL">All assigned deliveries</option>
            <option value="PENDING">Pending pickup</option>
            <option value="PICKED_UP">Picked up</option>
            <option value="IN_TRANSIT">In transit</option>
            <option value="DELIVERED">Delivered</option>
          </select>
        </label>
        <DeliveryTable
          deliveries={visibleDeliveries}
          onUpdated={refresh}
          showActions
          emptyMessage="There are no deliveries for this status."
        />
      </div>
    </section>
  );
}

export default DeliveryUpdateStatusPage;
