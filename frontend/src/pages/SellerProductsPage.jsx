import { useCallback, useEffect, useState } from "react";
import API from "../api/axios";
import SellerProductList from "../components/seller/SellerProductList";
import "../components/dashboard/DashboardPagePrimitives.css";
import "./SellerProductsPage.css";

function SellerProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await API.get("/products/mine");
    setProducts(data.products || []);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    API.get("/products/mine", { signal: controller.signal })
      .then(({ data }) => {
        if (active) setProducts(data.products || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load your products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  if (loading) return <p className="route-page-state" role="status">Loading your product listings…</p>;
  if (error) return <p className="route-page-error" role="alert">{error}</p>;

  return <section className="seller-products-page"><SellerProductList products={products} onChange={refresh} /></section>;
}

export default SellerProductsPage;
