import { useCallback, useEffect, useState } from "react";
import API from "../api/axios";
import OrderComplaintForm from "../components/buyer/OrderComplaintForm";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./BuyerOrdersPage.css";

function BuyerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [reportOrderId, setReportOrderId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [busyOrderId, setBusyOrderId] = useState("");

  const loadOrders = useCallback(async (signal) => {
    const { data } = await API.get("/orders/mine", { signal });
    setOrders(data.orders || []);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    API.get("/orders/mine", { signal: controller.signal })
      .then(({ data }) => setOrders(data.orders || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError" && !controller.signal.aborted) {
          setError(requestError.response?.data?.message || "Could not load your orders.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadOrders]);

  async function respondToDeliveryFee(order, action) {
    setBusyOrderId(order.id);
    setActionError("");
    setActionNotice("");
    try {
      await API.post(`/orders/${order.id}/delivery-fee/${action}`);
      await loadOrders();
      setActionNotice(action === "accept"
        ? `Delivery fee approved for order #${order.id.slice(0, 8).toUpperCase()}. Pay the partner in cash at delivery.`
        : "Delivery fee rejected. The seller can select another partner bid.");
    } catch (requestError) {
      setActionError(requestError.response?.data?.message || "Could not update the delivery fee decision.");
    } finally {
      setBusyOrderId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading your orders…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="buyer-orders-page">
      {actionError && <p className="route-page-error" role="alert">{actionError}</p>}
      {actionNotice && <p className="buyer-delivery-notice" role="status">{actionNotice}</p>}
      {orders.length === 0 ? <p className="route-page-empty">You have not placed any orders yet.</p> : (
        <div className="buyer-orders-list">
          {orders.map((order) => (
            <article className="buyer-order-card" key={order.id}>
              <div className="buyer-order-card-heading">
                <div><strong>Order #{order.id.slice(0, 8).toUpperCase()}</strong><span>{new Date(order.createdAt).toLocaleDateString()}</span></div>
                <span className={`route-status route-status-${order.status.toLowerCase()}`}>{order.status}</span>
              </div>
              <div className="buyer-order-card-lines">
                {order.items?.map((item) => (
                  <p key={item.id}>
                    <span>{item.product?.name || "Product"} × {item.quantity}</span>
                    <strong>Rs. {(Number(item.unitPrice) * item.quantity).toLocaleString()}</strong>
                  </p>
                ))}
              </div>
              <div className="buyer-order-card-footer">
                <span>{order.pickup ? "Seller pickup" : order.deliveryAddress}</span>
                <strong>Total Rs. {Number(order.totalAmount).toLocaleString()}</strong>
                <button className="route-action-button" type="button" onClick={() => setReportOrderId(reportOrderId === order.id ? "" : order.id)}>
                  {reportOrderId === order.id ? "Close report" : "Report an issue"}
                </button>
              </div>
              {order.delivery?.assignedPartner && order.delivery.finalFee != null && (
                <div className="buyer-delivery-fee">
                  <div>
                    <strong>Delivery by {order.delivery.assignedPartner.name}</strong>
                    <span>Delivery fee: Rs. {Number(order.delivery.finalFee).toLocaleString()}</span>
                  </div>
                  {order.delivery.buyerAcceptedFee ? (
                    <p>Fee approved. Please pay the delivery partner in cash when your order arrives.</p>
                  ) : order.delivery.status === "PENDING" && order.status === "PROCESSING" ? (
                    <div className="buyer-delivery-fee-actions">
                      <button
                        className="route-action-button"
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => respondToDeliveryFee(order, "accept")}
                      >
                        {busyOrderId === order.id ? "Saving…" : "Approve fare"}
                      </button>
                      <button
                        className="buyer-delivery-reject"
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => respondToDeliveryFee(order, "reject")}
                      >
                        Reject fare
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
              {reportOrderId === order.id && <OrderComplaintForm orderId={order.id} onClose={() => setReportOrderId("")} />}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default BuyerOrdersPage;
