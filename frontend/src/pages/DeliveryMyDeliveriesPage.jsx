import { useMemo } from "react";
import DeliveryTable from "../components/delivery/DeliveryTable";
import useDeliveries from "../components/delivery/useDeliveries";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./DeliveryMyDeliveriesPage.css";

function DeliveryMyDeliveriesPage() {
  const { deliveries, loading, error, refresh } = useDeliveries();
  const activeDeliveries = useMemo(() => deliveries.filter((delivery) => delivery.status !== "DELIVERED"), [deliveries]);

  if (loading) return <p className="route-page-state" role="status">Loading active deliveries…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="delivery-my-deliveries-page">
      <div className="route-panel">
        <div className="route-panel-heading"><h2>Active deliveries</h2><span>{activeDeliveries.length} in progress</span></div>
        <DeliveryTable
          deliveries={activeDeliveries}
          onUpdated={refresh}
          showActions
          emptyMessage="No active deliveries have been assigned to you."
        />
      </div>
    </section>
  );
}

export default DeliveryMyDeliveriesPage;
