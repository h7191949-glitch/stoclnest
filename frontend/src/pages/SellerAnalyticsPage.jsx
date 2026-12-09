import { useEffect, useState } from "react";
import { Boxes, CircleDollarSign, ClipboardList } from "lucide-react";
import API from "../api/axios";
import StatCard from "../components/dashboard/StatCard";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./SellerAnalyticsPage.css";

function SellerAnalyticsPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      API.get("/orders/seller", { signal: controller.signal }),
      API.get("/products/mine", { signal: controller.signal }),
    ])
      .then(([ordersResponse, productsResponse]) => {
        setOrders(ordersResponse.data.orders || []);
        setProducts(productsResponse.data.products || []);
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load sales analytics.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading sales analytics…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  const delivered = orders.filter((order) => order.status === "DELIVERED");
  const sales = delivered.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const unitsSold = delivered.reduce(
    (sum, order) => sum + (order.items || []).reduce((count, item) => count + item.quantity, 0),
    0
  );

  return (
    <section className="seller-analytics-page">
      <div className="dashboard-stat-grid">
        <StatCard icon={CircleDollarSign} label="Completed sales" value={`Rs. ${sales.toLocaleString()}`} />
        <StatCard icon={ClipboardList} label="Delivered orders" value={delivered.length} tone="blue" />
        <StatCard icon={Boxes} label="Units delivered" value={unitsSold} tone="amber" />
      </div>
      <section className="route-panel">
        <div className="route-panel-heading"><h2>Listing status</h2><span>{products.length} total</span></div>
        <div className="seller-analytics-status">
          {["ACTIVE", "PENDING", "INACTIVE", "EXPIRED"].map((status) => (
            <div key={status}><span>{status}</span><strong>{products.filter((product) => product.status === status).length}</strong></div>
          ))}
        </div>
      </section>
    </section>
  );
}

export default SellerAnalyticsPage;
