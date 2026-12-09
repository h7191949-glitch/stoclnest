import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../api/axios";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./SellerInventoryPage.css";

function SellerInventoryPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/products/mine", { signal: controller.signal })
      .then(({ data }) => setProducts(data.products || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load your inventory.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading your inventory…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  const unitsAvailable = products.reduce((sum, product) => sum + product.quantity, 0);
  const outOfStock = products.filter((product) => product.quantity === 0).length;
  const belowMinimum = products.filter((product) => product.quantity > 0 && product.quantity < product.minOrderQty).length;

  return (
    <section className="seller-inventory-page">
      <div className="seller-inventory-summary">
        <article><span>Total listed units</span><strong>{unitsAvailable}</strong></article>
        <article><span>Out of stock</span><strong>{outOfStock}</strong></article>
        <article><span>Below minimum order</span><strong>{belowMinimum}</strong></article>
      </div>
      <section className="route-panel">
        <div className="route-panel-heading">
          <h2>Stock by product</h2>
          <Link className="route-inline-link" to="/seller/products">Manage listings</Link>
        </div>
        {products.length === 0 ? <p className="route-page-empty">You have not listed any inventory yet.</p> : (
          <div className="route-table-wrap">
            <table className="route-table">
              <thead><tr><th>Product</th><th>Expiry</th><th>Minimum order</th><th>Available stock</th><th>Availability</th></tr></thead>
              <tbody>
                {products.map((product) => {
                  const availability = product.quantity === 0 ? "Out of stock"
                    : product.quantity < product.minOrderQty ? "Below minimum" : "Available";
                  return (
                    <tr key={product.id}>
                      <td>{product.name}</td><td>{new Date(product.expiryDate).toLocaleDateString()}</td>
                      <td>{product.minOrderQty}</td><td>{product.quantity}</td>
                      <td><span className={`route-status route-status-${availability === "Available" ? "active" : "pending"}`}>{availability}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}

export default SellerInventoryPage;
