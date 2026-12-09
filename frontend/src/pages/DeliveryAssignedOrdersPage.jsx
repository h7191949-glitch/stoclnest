import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import DeliveryTable from "../components/delivery/DeliveryTable";
import useDeliveries from "../components/delivery/useDeliveries";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./DeliveryAssignedOrdersPage.css";

function DeliveryAssignedOrdersPage() {
  const [searchParams] = useSearchParams();
  const { deliveries, loading, error } = useDeliveries();
  const selectedOrder = searchParams.get("order");
  const assignedOrders = useMemo(
    () => selectedOrder ? deliveries.filter((delivery) => delivery.orderId === selectedOrder || delivery.order?.id === selectedOrder) : deliveries,
    [deliveries, selectedOrder]
  );

  if (loading) return <p className="route-page-state" role="status">Loading assigned orders…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="delivery-assigned-orders-page">
      <div className="route-panel">
        <div className="route-panel-heading"><h2>{selectedOrder ? "Selected assigned order" : "All assigned orders"}</h2><span>{assignedOrders.length} orders</span></div>
        <DeliveryTable
          deliveries={assignedOrders}
          emptyMessage={selectedOrder ? "That order is not assigned to your account." : "No orders have been assigned to you."}
        />
      </div>
    </section>
  );
}

export default DeliveryAssignedOrdersPage;
