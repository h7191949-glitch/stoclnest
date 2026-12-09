import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ShoppingCart, Clock, ArrowLeft } from "lucide-react";
import API from "../api/axios";
import { useCart } from "../context/useCart";
import Navbar from "../components/layout/Navbar";
import TopBar from "../components/layout/TopBar";
import Footer from "../components/layout/Footer";
import "./ProductDetailsPage.css";

function ProductDetailsPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [productState, setProductState] = useState({ id: "", product: null, loading: true, error: "" });
  const [notice, setNotice] = useState("");
  const [quantity, setQuantity] = useState(1);
  const currentProduct = productState.id === id ? productState.product : null;
  const loading = productState.id !== id || productState.loading;
  const error = productState.id === id ? productState.error : "";

  useEffect(() => {
    const controller = new AbortController();
    API.get(`/products/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        setProductState({ id, product: data.product, loading: false, error: "" });
        setQuantity(data.product.minOrderQty || 1);
      })
      .catch((requestError) => {
        if (requestError.name !== "CanceledError") {
          setProductState({
            id,
            product: null,
            loading: false,
            error: requestError.response?.data?.message || "Could not load this product.",
          });
        }
      })
    return () => controller.abort();
  }, [id]);

  function handleAdd() {
    const result = addItem(currentProduct, quantity);
    setNotice(result.success ? "Added to your cart." : result.message);
  }

  return (
    <>
      <TopBar />
      <Navbar />
      <main className="product-detail-page">
        <Link className="back-link" to="/shop"><ArrowLeft size={16} /> Back to products</Link>
        {loading && <p className="page-state" role="status">Loading product…</p>}
        {error && <p className="page-state error-state" role="alert">{error}</p>}
        {!loading && !error && currentProduct && (
          <article className="product-detail-card">
            <div className="product-detail-image">
              {currentProduct.image ? <img src={currentProduct.image} alt={currentProduct.name} /> : <span aria-hidden="true">🛍️</span>}
            </div>
            <div className="product-detail-info">
              <p className="detail-eyebrow">{currentProduct.category?.name || "StockNest product"}</p>
              <h1>{currentProduct.name}</h1>
              <p className="detail-description">{currentProduct.description || "A quality surplus product available at a discounted price."}</p>
              <p className="detail-expiry"><Clock size={16} /> Expires {new Date(currentProduct.expiryDate).toLocaleDateString()}</p>
              <p className="detail-stock">{currentProduct.quantity} units available · Minimum order {currentProduct.minOrderQty || 1}</p>
              <div className="product-price detail-price">
                {currentProduct.originalPrice > currentProduct.price && <del>Rs. {currentProduct.originalPrice}</del>}
                <strong>Rs. {currentProduct.price}</strong>
              </div>
              <p className="seller-details">
                Sold by {currentProduct.seller?.name || "Verified StockNest seller"}
              </p>
              <label className="detail-quantity">
                Quantity
                <input
                  type="number"
                  min={currentProduct.minOrderQty || 1}
                  max={currentProduct.quantity}
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(Number(event.target.value))}
                />
              </label>
              {notice && <p className="detail-notice" role="status">{notice}</p>}
              <button className="detail-add-btn" onClick={handleAdd} disabled={currentProduct.quantity < 1}>
                <ShoppingCart size={17} /> Add to Cart
              </button>
            </div>
          </article>
        )}
      </main>
      <Footer />
    </>
  );
}

export default ProductDetailsPage;
