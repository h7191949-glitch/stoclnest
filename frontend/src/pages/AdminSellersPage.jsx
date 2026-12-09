import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminSellersPage.css";

function AdminSellersPage() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/admin/users", { signal: controller.signal })
      .then(({ data }) => setSellers((data.users || []).filter((user) => user.role === "SELLER")))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load seller accounts.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading seller accounts…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="admin-sellers-page">
      <div className="route-panel">
        <div className="route-panel-heading">
          <h2>Seller accounts</h2>
          <Link className="route-inline-link" to="/admin/seller-verification">Review pending verification</Link>
        </div>
        {sellers.length === 0 ? <p className="route-page-empty">No seller accounts have been registered.</p> : (
          <div className="route-table-wrap">
            <table className="route-table">
              <thead><tr><th>Seller</th><th>Email</th><th>Joined</th><th>Verification</th><th>Account</th></tr></thead>
              <tbody>
                {sellers.map((seller) => (
                  <tr key={seller.id}>
                    <td>{seller.name}</td><td>{seller.email}</td><td>{new Date(seller.createdAt).toLocaleDateString()}</td>
                    <td>{seller.sellerVerified ? "Verified" : "Pending / rejected"}</td>
                    <td>{seller.isActive && seller.sellerActive ? "Active" : "Inactive"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default AdminSellersPage;
