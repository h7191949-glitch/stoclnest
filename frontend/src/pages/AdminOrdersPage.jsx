import { useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminOrdersPage.css";

function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/admin/orders", { signal: controller.signal })
      .then(({ data }) => setOrders(data.orders || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load platform orders.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading platform orders…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="admin-orders-page">
      {orders.length === 0 ? <p className="route-page-empty">No marketplace orders have been placed.</p> : (
        <div className="route-panel route-table-wrap">
          <table className="route-table">
            <thead><tr><th>Order</th><th>Buyer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Delivery</th><th>Placed</th></tr></thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>#{order.id.slice(0, 8).toUpperCase()}</td><td>{order.buyer?.name || "Buyer"}</td>
                  <td>{order.items?.reduce((count, item) => count + item.quantity, 0) || 0}</td>
                  <td>Rs. {Number(order.totalAmount).toLocaleString()}</td><td>{order.paymentMethod || "COD"}</td>
                  <td><span className={`route-status route-status-${order.status.toLowerCase()}`}>{order.status}</span></td>
                  <td>{order.delivery?.assignedPartner?.name || (order.pickup ? "Customer pickup" : "Unassigned")}</td>
                  <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminOrdersPage;
