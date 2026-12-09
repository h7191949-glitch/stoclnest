import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Boxes, ClipboardList, Users } from "lucide-react";
import API from "../api/axios";
import StatCard from "../components/dashboard/StatCard";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/admin/summary", { signal: controller.signal })
      .then(({ data }) => setSummary(data.summary || {}))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load administration metrics.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading administration dashboard…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="admin-dashboard-page">
      <div className="dashboard-stat-grid">
        <StatCard icon={Users} label="Total Users" value={summary.totalUsers ?? summary.users ?? 0} />
        <StatCard icon={Users} label="Total Sellers" value={summary.totalSellers ?? 0} tone="blue" />
        <StatCard icon={Boxes} label="Total Products" value={summary.totalProducts ?? 0} />
        <StatCard icon={ClipboardList} label="Total Orders" value={summary.totalOrders ?? 0} tone="amber" />
        <StatCard icon={Boxes} label="Units Rescued" value={summary.totalStockRescued ?? 0} />
        <StatCard icon={AlertTriangle} label="Pending Review" value={(summary.sellersPending || 0) + (summary.productsPending || 0)} tone="red" />
      </div>
      <section className="admin-overview-links">
        <Link to="/admin/users">Manage users</Link>
        <Link to="/admin/seller-verification">Review seller applications</Link>
        <Link to="/admin/product-approvals">Review pending products</Link>
        <Link to="/admin/orders">Review platform orders</Link>
        <Link to="/admin/complaints">Open complaints</Link>
        <Link to="/admin/analytics">View marketplace analytics</Link>
        <Link to="/admin/delivery-management">Manage deliveries</Link>
      </section>
    </section>
  );
}

export default AdminDashboard;
