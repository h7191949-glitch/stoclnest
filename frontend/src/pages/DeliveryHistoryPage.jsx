import { useMemo } from "react";
import DeliveryTable from "../components/delivery/DeliveryTable";
import useDeliveries from "../components/delivery/useDeliveries";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./DeliveryHistoryPage.css";

function DeliveryHistoryPage() {
  const { deliveries, loading, error } = useDeliveries();
  const completed = useMemo(() => deliveries.filter((delivery) => delivery.status === "DELIVERED"), [deliveries]);

  if (loading) return <p className="route-page-state" role="status">Loading delivery history…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="delivery-history-page">
      <div className="route-panel">
        <div className="route-panel-heading"><h2>Completed deliveries</h2><span>{completed.length} delivered</span></div>
        <DeliveryTable deliveries={completed} emptyMessage="Completed deliveries will appear here." />
      </div>
    </section>
  );
}

export default DeliveryHistoryPage;
