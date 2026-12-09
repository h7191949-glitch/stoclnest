import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BadgeDollarSign, Leaf, PackageCheck, ShoppingCart } from "lucide-react";
import API from "../api/axios";
import StatCard from "../components/dashboard/StatCard";
import ProductCard from "../components/home/ProductCard";
import { useCart } from "../context/useCart";
import "./BuyerDashboard.css";

function BuyerDashboard() {
  const { itemCount } = useCart();
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      API.get("/orders/mine", { signal: controller.signal }),
      API.get("/products", { params: { limit: 3, sort: "expiryDate" }, signal: controller.signal }),
    ])
      .then(([ordersResponse, productsResponse]) => {
        setOrders(ordersResponse.data.orders || []);
        setDeals(productsResponse.data.products || []);
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load your buyer dashboard.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const completedOrders = orders.filter((order) => order.status !== "CANCELLED");
  const totalSpent = completedOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const itemsOrdered = completedOrders.reduce(
    (sum, order) => sum + (order.items || []).reduce((count, item) => count + item.quantity, 0),
    0
  );

  return (
    <section className="buyer-dashboard-page">
      {location.state?.notice && <p className="dashboard-notice" role="status">{location.state.notice}</p>}
      {loading && <p className="dashboard-state" role="status">Loading your dashboard…</p>}
      {error && <p className="dashboard-error" role="alert">{error}</p>}
      {!loading && !error && (
        <>
          <div className="dashboard-stat-grid">
            <StatCard icon={ShoppingCart} label="Items in Cart" value={itemCount} detail="Products waiting in your cart" />
            <StatCard icon={PackageCheck} label="Total Orders" value={orders.length} />
            <StatCard icon={BadgeDollarSign} label="Total Spent" value={`Rs. ${totalSpent.toLocaleString()}`} />
            <StatCard icon={Leaf} label="Items Rescued" value={itemsOrdered} detail="Products saved from waste" />
          </div>
          <section className="dashboard-panel buyer-overview-deals">
            <div className="dashboard-panel-heading">
              <h2>Popular Deals</h2>
              <Link to="/buyer/products">Browse all</Link>
            </div>
            {deals.length ? (
              <div className="buyer-deals-grid">
                {deals.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : <p className="dashboard-empty">No active products are available.</p>}
          </section>
          <div className="buyer-overview-links">
            <Link to="/buyer/orders">View my orders</Link>
            <Link to="/buyer/track-order">Track a delivery</Link>
            <Link to="/buyer/cart">Open cart ({itemCount})</Link>
          </div>
        </>
      )}
    </section>
  );
}

export default BuyerDashboard;
