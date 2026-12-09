import { useCallback, useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminComplaintsPage.css";

function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await API.get("/admin/complaints");
    setComplaints(data.complaints || []);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    API.get("/admin/complaints", { signal: controller.signal })
      .then(({ data }) => {
        if (active) setComplaints(data.complaints || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load buyer reports.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function updateComplaint(complaint, status) {
    setBusyId(complaint.id);
    setError("");
    try {
      await API.patch(`/admin/complaints/${complaint.id}/status`, { status });
      await refresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this report.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading buyer reports…</p>;

  return (
    <section className="admin-complaints-page">
      {error && <p className="route-page-error" role="alert">{error}</p>}
      {complaints.length === 0 ? <p className="route-page-empty">No buyer reports have been submitted.</p> : (
        <div className="admin-complaint-list">
          {complaints.map((complaint) => (
            <article className="route-panel admin-complaint-card" key={complaint.id}>
              <div className="admin-complaint-copy">
                <h2>{complaint.subject}</h2>
                <p>{complaint.description}</p>
                <span>Order #{complaint.order?.id?.slice(0, 8).toUpperCase()} · {complaint.reporter?.name || "Buyer"} · {new Date(complaint.createdAt).toLocaleDateString()}</span>
                {complaint.response && <p className="admin-complaint-response">Response: {complaint.response}</p>}
              </div>
              <span className={`route-status route-status-${complaint.status.toLowerCase()}`}>{complaint.status}</span>
              <div className="admin-complaint-actions">
                {complaint.status === "OPEN" && <button className="route-action-button" disabled={busyId === complaint.id} onClick={() => updateComplaint(complaint, "IN_REVIEW")}>Review</button>}
                {!["RESOLVED", "REJECTED"].includes(complaint.status) && <button className="route-action-button" disabled={busyId === complaint.id} onClick={() => updateComplaint(complaint, "RESOLVED")}>Resolve</button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminComplaintsPage;
