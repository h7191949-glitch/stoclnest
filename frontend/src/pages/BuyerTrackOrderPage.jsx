import { useEffect, useState } from "react";
import API from "../api/axios";
import OrderTrackingCard from "../components/buyer/OrderTrackingCard";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./BuyerTrackOrderPage.css";

function BuyerTrackOrderPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/orders/mine", { signal: controller.signal })
      .then(({ data }) => setOrders(data.orders || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load order tracking.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading delivery progress…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="buyer-tracking-page">
      {orders.length === 0 ? <p className="route-page-empty">Place an order to follow its delivery status.</p> : (
        <div className="buyer-tracking-list">
          {orders.map((order) => <OrderTrackingCard key={order.id} order={order} />)}
        </div>
      )}
    </section>
  );
}

export default BuyerTrackOrderPage;
