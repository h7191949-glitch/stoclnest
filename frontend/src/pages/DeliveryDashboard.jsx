import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock3, PackageCheck, Truck } from "lucide-react";
import API from "../api/axios";
import StatCard from "../components/dashboard/StatCard";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./DeliveryDashboard.css";

function DeliveryDashboard() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/delivery/mine", { signal: controller.signal })
      .then(({ data }) => setDeliveries(data.deliveries || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load your delivery overview.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading your delivery overview…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  const pending = deliveries.filter((delivery) => delivery.status === "PENDING").length;
  const inTransit = deliveries.filter((delivery) => delivery.status === "IN_TRANSIT").length;
  const completed = deliveries.filter((delivery) => delivery.status === "DELIVERED").length;

  return (
    <section className="delivery-dashboard-page">
      <div className="dashboard-stat-grid">
        <StatCard icon={PackageCheck} label="Assigned Deliveries" value={deliveries.length} />
        <StatCard icon={Clock3} label="Pending Pickup" value={pending} tone="amber" />
        <StatCard icon={Truck} label="In Transit" value={inTransit} tone="blue" />
        <StatCard icon={CheckCircle2} label="Completed" value={completed} />
      </div>
      <section className="delivery-dashboard-links">
        <Link to="/delivery/my-deliveries">Open active deliveries ({deliveries.length - completed})</Link>
        <Link to="/delivery/assigned-orders">View assigned orders</Link>
        <Link to="/delivery/update-status">Update delivery status</Link>
        <Link to="/delivery/history">View completed deliveries ({completed})</Link>
      </section>
    </section>
  );
}

export default DeliveryDashboard;
