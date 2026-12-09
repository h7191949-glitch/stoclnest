import { useEffect, useState } from "react";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./AdminProductsPage.css";

function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/admin/products", { signal: controller.signal })
      .then(({ data }) => setProducts(data.products || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load marketplace products.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading marketplace products…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return (
    <section className="admin-products-page">
      {products.length === 0 ? <p className="route-page-empty">No product listings are available.</p> : (
        <div className="route-panel route-table-wrap">
          <table className="route-table">
            <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>Price</th><th>Stock</th><th>Expiry</th><th>Status</th></tr></thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td><td>{product.seller?.name || "Seller"}</td><td>{product.category?.name || "—"}</td>
                  <td>Rs. {Number(product.price).toLocaleString()}</td><td>{product.quantity}</td>
                  <td>{new Date(product.expiryDate).toLocaleDateString()}</td>
                  <td><span className={`route-status route-status-${product.status.toLowerCase()}`}>{product.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminProductsPage;
