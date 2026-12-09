import { useCallback, useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminProductApprovalsPage.css";

function AdminProductApprovalsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await API.get("/admin/products/pending");
    setProducts(data.products || []);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    API.get("/admin/products/pending", { signal: controller.signal })
      .then(({ data }) => {
        if (active) setProducts(data.products || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load pending products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function reviewProduct(product, approved) {
    setBusyId(product.id);
    setError("");
    try {
      await API.patch(`/admin/products/${product.id}/status`, { status: approved ? "ACTIVE" : "INACTIVE" });
      await refresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update product approval.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) return <p className="route-page-state" role="status">Loading product applications…</p>;

  return (
    <section className="admin-product-approvals-page">
      {error && <p className="route-page-error" role="alert">{error}</p>}
      {products.length === 0 ? <p className="route-page-empty">There are no product listings awaiting approval.</p> : (
        <div className="admin-product-approval-list">
          {products.map((product) => (
            <article className="route-panel admin-product-approval-card" key={product.id}>
              <div>
                <h2>{product.name}</h2>
                <p>{product.seller?.name || "Seller"} · {product.category?.name || "Uncategorized"}</p>
                <span>Expires {new Date(product.expiryDate).toLocaleDateString()} · Stock {product.quantity}</span>
              </div>
              <strong>Rs. {Number(product.price).toLocaleString()}</strong>
              <div className="admin-product-approval-actions">
                <button className="route-action-button" disabled={busyId === product.id} onClick={() => reviewProduct(product, true)}>Approve</button>
                <button className="admin-reject-button" disabled={busyId === product.id} onClick={() => reviewProduct(product, false)}>Reject</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminProductApprovalsPage;
