import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import API from "../../api/axios";
import ProductCard from "../home/ProductCard";
import "./ProductCatalog.css";

function ProductCatalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = searchParams.toString();
  const filtersFromUrl = new URLSearchParams(queryKey);
  const [draft, setDraft] = useState(null);
  const filters = draft?.key === queryKey ? draft : {
    key: queryKey,
    search: filtersFromUrl.get("search") || "",
    categoryId: filtersFromUrl.get("category") || "",
    minPrice: filtersFromUrl.get("minPrice") || "",
    maxPrice: filtersFromUrl.get("maxPrice") || "",
  };
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState("");
  const [productState, setProductState] = useState({ key: "", products: [], loading: true, error: "" });
  const loading = productState.key !== queryKey || productState.loading;
  const error = productState.key === queryKey ? productState.error : "";

  useEffect(() => {
    let active = true;
    API.get("/categories")
      .then(({ data }) => {
        if (active) setCategories(data.categories || []);
      })
      .catch((requestError) => {
        if (active) setCategoriesError(requestError.response?.data?.message || "Could not load categories.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const appliedFilters = new URLSearchParams(queryKey);
    API.get("/products", {
      params: {
        search: appliedFilters.get("search") || "",
        categoryId: appliedFilters.get("category") || "",
        minPrice: appliedFilters.get("minPrice") || "",
        maxPrice: appliedFilters.get("maxPrice") || "",
      },
      signal: controller.signal,
    })
      .then(({ data }) => setProductState({ key: queryKey, products: data.products || [], loading: false, error: "" }))
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setProductState({
            key: queryKey,
            products: [],
            loading: false,
            error: requestError.response?.data?.message || "Could not load products.",
          });
        }
      });
    return () => controller.abort();
  }, [queryKey]);

  function updateFilter(event) {
    setDraft({ ...filters, [event.target.name]: event.target.value });
  }

  function applyFilters(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    if (filters.search.trim()) next.set("search", filters.search.trim());
    if (filters.categoryId) next.set("category", filters.categoryId);
    if (filters.minPrice) next.set("minPrice", filters.minPrice);
    if (filters.maxPrice) next.set("maxPrice", filters.maxPrice);
    setSearchParams(next);
  }

  function clearFilters() {
    setDraft(null);
    setSearchParams({});
  }

  return (
    <div className="product-catalog">
      <form className="product-filters" onSubmit={applyFilters}>
        <label>
          Search products
          <input name="search" value={filters.search} onChange={updateFilter} placeholder="Product name…" />
        </label>
        <label>
          Category
          <select name="categoryId" value={filters.categoryId} onChange={updateFilter}>
            <option value="">All categories</option>
            {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>
          Minimum price
          <input name="minPrice" type="number" min="0" value={filters.minPrice} onChange={updateFilter} />
        </label>
        <label>
          Maximum price
          <input name="maxPrice" type="number" min="0" value={filters.maxPrice} onChange={updateFilter} />
        </label>
        <div className="product-filter-actions">
          <button type="submit">Apply filters</button>
          <button className="product-filter-reset" type="button" onClick={clearFilters}>Clear</button>
        </div>
      </form>

      {categoriesError && <p className="page-state error-state" role="alert">{categoriesError}</p>}
      {loading && <p className="page-state" role="status">Loading products…</p>}
      {error && <p className="page-state error-state" role="alert">{error}</p>}
      {!loading && !error && productState.products.length === 0 && (
        <p className="page-state">No active products match these filters.</p>
      )}
      {!loading && !error && productState.products.length > 0 && (
        <div className="shop-products-grid">
          {productState.products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
    </div>
  );
}

export default ProductCatalog;
