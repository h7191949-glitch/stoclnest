
import { useEffect, useState } from "react";
import API from "../../api/axios";
import CategoryCard from "./CategoryCard";
import "./CategoriesSection.css";

function CategoriesSection() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get("/categories", { signal: controller.signal })
      .then(({ data }) => setCategories(data.categories || []))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setError(requestError.response?.data?.message || "Could not load categories.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="categories-section" id="categories">
      <div className="section-heading">
        <h2>Shop by Category</h2>
        <a href="/shop">View All Categories <span aria-hidden="true">→</span></a>
      </div>
      {loading && <p className="section-status" role="status">Loading categories…</p>}
      {error && <p className="section-status section-error" role="alert">{error}</p>}
      {!loading && !error && categories.length === 0 && (
        <p className="section-status">No categories are available yet.</p>
      )}
      {!loading && !error && categories.length > 0 && (
        <div className="categories-grid">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      )}
    </section>
  );
}

export default CategoriesSection;
