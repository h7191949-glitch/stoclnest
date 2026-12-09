import { useEffect, useState } from "react";
import { AlertTriangle, Boxes, ClipboardList, Users } from "lucide-react";
import API from "../api/axios";
import StatCard from "../components/dashboard/StatCard";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminAnalyticsPage.css";

function AdminAnalyticsPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/admin/summary", { signal: controller.signal })
      .then(({ data }) => setSummary(data.summary || {}))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load marketplace analytics.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading marketplace analytics…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  const orderStatuses = Object.entries(summary.orders || {});

  return (
    <section className="admin-analytics-page">
      <div className="dashboard-stat-grid">
        <StatCard icon={Users} label="Registered users" value={summary.totalUsers ?? summary.users ?? 0} />
        <StatCard icon={Boxes} label="Marketplace products" value={summary.totalProducts ?? 0} tone="blue" />
        <StatCard icon={ClipboardList} label="Gross order value" value={`Rs. ${Number(summary.grossOrderValue || 0).toLocaleString()}`} tone="amber" />
        <StatCard icon={AlertTriangle} label="Open complaints" value={summary.complaintsOpen ?? 0} tone="red" />
      </div>
      <section className="route-panel">
        <div className="route-panel-heading"><h2>Orders by status</h2><span>{summary.totalOrders ?? 0} total</span></div>
        {orderStatuses.length === 0 ? <p className="route-page-empty">No order activity has been recorded.</p> : (
          <div className="admin-analytics-status">
            {orderStatuses.map(([status, count]) => (
              <div key={status}><span>{status.replace("_", " ")}</span><strong>{count}</strong></div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}

export default AdminAnalyticsPage;
