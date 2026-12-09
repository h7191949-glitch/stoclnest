import { useCallback, useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminSellerVerificationPage.css";

function AdminSellerVerificationPage() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await API.get("/admin/sellers/pending");
    setSellers(data.sellers || []);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    API.get("/admin/sellers/pending", { signal: controller.signal })
      .then(({ data }) => {
        if (active) setSellers(data.sellers || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load pending sellers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function reviewSeller(seller, approved) {
    setBusyId(seller.id);
    setError("");
    try {
      await API.patch(`/admin/sellers/${seller.id}/status`, { verified: approved, active: approved });
      await refresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update seller verification.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading seller applications…</p>;

  return (
    <section className="admin-seller-verification-page">
      {error && <p className="route-page-error" role="alert">{error}</p>}
      {sellers.length === 0 ? <p className="route-page-empty">There are no seller applications awaiting review.</p> : (
        <div className="admin-verification-list">
          {sellers.map((seller) => (
            <article className="route-panel admin-verification-card" key={seller.id}>
              <div>
                <h2>{seller.name}</h2>
                <p>{seller.email}</p>
                <span>Applied {new Date(seller.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="admin-verification-actions">
                <button className="route-action-button" disabled={busyId === seller.id} onClick={() => reviewSeller(seller, true)}>Approve</button>
                <button className="admin-reject-button" disabled={busyId === seller.id} onClick={() => reviewSeller(seller, false)}>Reject</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminSellerVerificationPage;
