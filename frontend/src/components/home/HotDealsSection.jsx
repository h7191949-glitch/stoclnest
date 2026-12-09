
import { useEffect, useState } from "react";
import API from "../../api/axios";
import ProductCard from "./ProductCard";
import "./HotDealsSection.css";

function HotDealsSection() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/products", { params: { limit: 4, sort: "expiryDate" }, signal: controller.signal })
      .then(({ data }) => setProducts(data.products || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load current deals.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="hot-deals-section" id="deals">
      <div className="section-heading">
        <h2>Hot Deals</h2>
        <a href="/shop">View All Products <span aria-hidden="true">→</span></a>
      </div>
      {loading && <p className="section-status" role="status">Loading deals…</p>}
      {error && <p className="section-status section-error" role="alert">{error}</p>}
      {!loading && !error && products.length === 0 && (
        <p className="section-status">There are no active deals right now.</p>
      )}
      {!loading && !error && products.length > 0 && (
        <div className="products-grid">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </section>
  );
}

export default HotDealsSection;
